import {
  AuditRepository,
  type DbExecutor,
} from '../repositories/auditRepository.ts';
import type {
  AuditLogListResponseDto,
  AuditLogResponseDto,
  CreateAuditLogDto,
} from '../dtos/auditDtos.ts';
import type { AuditQueryInput } from '../schemas/auditSchema.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';

type AuditRow = NonNullable<Awaited<ReturnType<AuditRepository['findById']>>>;

export class AuditService {
  private auditRepository: AuditRepository;

  constructor(auditRepository: AuditRepository = new AuditRepository()) {
    this.auditRepository = auditRepository;
  }

  private parseMetadata(raw: string | null): Record<string, unknown> | null {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null
        ? (parsed as Record<string, unknown>)
        : { value: parsed };
    } catch {
      return { raw };
    }
  }

  private toDto(row: AuditRow): AuditLogResponseDto {
    return {
      id: row.id,
      userId: row.userId,
      userName: row.userName,
      userEmail: row.userEmail,
      action: row.action,
      targetTable: row.targetTable,
      targetId: row.targetId,
      metadata: this.parseMetadata(row.metadata),
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : row.createdAt
            ? new Date(row.createdAt).toISOString()
            : new Date().toISOString(),
    };
  }

  async getAuditLogs(query: AuditQueryInput): Promise<AuditLogListResponseDto> {
    const { rows, total } = await this.auditRepository.findAll(query);
    const totalPages = Math.ceil(total / query.pageSize);

    return {
      items: rows.map((row) => this.toDto(row)),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages,
      },
    };
  }

  async getAuditLogById(id: number): Promise<AuditLogResponseDto> {
    const row = await this.auditRepository.findById(id);
    if (!row) {
      throw new NotFoundError('Audit log tidak ditemukan');
    }
    return this.toDto(row);
  }

  async recordAudit(input: CreateAuditLogDto, executor?: DbExecutor) {
    return await this.auditRepository.create(
      {
        userId: input.userId,
        action: input.action,
        targetTable: input.targetTable,
        targetId: input.targetId,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
      executor,
    );
  }
}
