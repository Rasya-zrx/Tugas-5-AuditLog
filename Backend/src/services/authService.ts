import bcrypt from 'bcryptjs';
import { UserRepository } from '../repositories/userRepository.ts';
import { AuditService } from './auditService.ts';
import { signToken, type AuthUser } from './tokenService.ts';
import { AppError } from '../errors/AppError.ts';
import { UnauthorizedError } from '../errors/UnauthorizedError.ts';
import type { LoginInput, RegisterInput } from '../schemas/authSchema.ts';
import type { AuthUserDto, LoginResponseDto } from '../dtos/authDtos.ts';
import type { RequestAuditContext } from '../utils/requestContext.ts';

type UserRow = NonNullable<Awaited<ReturnType<UserRepository['findByEmail']>>>;

/** Biaya bcrypt: jumlah iterasi hashing. Makin besar = makin lambat & aman. */
function getSaltRounds(): number {
  return Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
}

export class AuthService {
  private userRepository: UserRepository;
  private auditService: AuditService;

  constructor(
    userRepository: UserRepository = new UserRepository(),
    auditService: AuditService = new AuditService(),
  ) {
    this.userRepository = userRepository;
    this.auditService = auditService;
  }

  // Mapping row DB -> DTO. Perhatikan passwordHash SENGAJA tidak ikut,
  // itulah gunanya DTO: bentuk respons API tidak sama dengan bentuk tabel.
  private toDto(row: UserRow): AuthUserDto {
    return { id: row.id, name: row.name, email: row.email, role: row.role };
  }

  private async safeRecordAuthAudit(params: {
    userId: number;
    role: string;
    action: 'LOGIN' | 'LOGOUT';
    result: 'success' | 'failed';
    reqContext: RequestAuditContext;
  }): Promise<void> {
    try {
      await this.auditService.recordAudit({
        userId: params.userId,
        action: params.action,
        targetTable: 'USERS',
        targetId: params.userId,
        metadata: {
          role: params.role,
          ip_address: params.reqContext.ipAddress,
          user_agent: params.reqContext.userAgent,
          result: params.result,
        },
      });
    } catch (err) {
      // Login dan logout bersifat best-effort: kegagalan menulis audit tidak menggagalkan autentikasi.
      console.error(`Gagal mencatat audit ${params.action}:`, err);
    }
  }

  async register(input: RegisterInput): Promise<AuthUserDto> {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'Email sudah terdaftar');
    }

    // Password di-hash dengan salt acak. Password asli tidak pernah disimpan
    // dan tidak pernah dikembalikan ke client.
    const passwordHash = await bcrypt.hash(input.password, getSaltRounds());

    const row = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      // Role ditentukan server, bukan client. Pendaftaran mandiri = customer.
      role: 'customer',
    });
    if (!row) throw new AppError(500, 'User gagal dibuat');

    return this.toDto(row);
  }

  async login(
    input: LoginInput,
    reqContext: RequestAuditContext = { ipAddress: 'unknown', userAgent: 'unknown' },
  ): Promise<LoginResponseDto> {
    const row = await this.userRepository.findByEmail(input.email);

    // Pesan sengaja sama untuk "email tidak terdaftar" dan "password salah",
    // supaya penyerang tidak bisa menebak email mana yang memang terdaftar.
    if (!row) throw new UnauthorizedError('Email atau password salah');

    const passwordValid = await bcrypt.compare(input.password, row.passwordHash);
    if (!passwordValid) {
      await this.safeRecordAuthAudit({
        userId: row.id,
        role: row.role,
        action: 'LOGIN',
        result: 'failed',
        reqContext,
      });
      throw new UnauthorizedError('Email atau password salah');
    }

    const user: AuthUser = this.toDto(row);

    await this.safeRecordAuthAudit({
      userId: user.id,
      role: user.role,
      action: 'LOGIN',
      result: 'success',
      reqContext,
    });

    return {
      token: signToken(user),
      tokenType: 'Bearer',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '2h',
      user,
    };
  }

  async logout(
    user: AuthUser,
    reqContext: RequestAuditContext = { ipAddress: 'unknown', userAgent: 'unknown' },
  ): Promise<{ message: string }> {
    await this.safeRecordAuthAudit({
      userId: user.id,
      role: user.role,
      action: 'LOGOUT',
      result: 'success',
      reqContext,
    });

    return { message: 'Logout berhasil' };
  }
}
