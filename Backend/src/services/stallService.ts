import { getDb } from "../db/index.ts";
import { StallRepository, type FindAllParams } from "../repositories/stallRepository.ts";
import { MenuItemRepository } from "../repositories/menuItemRepository.ts";
import { AuditService } from "./auditService.ts";
import type { MenuItemDto, StallResponseDto } from "../dtos/stallDto.ts";
import { NotFoundError } from "../errors/NotFoundError.ts";
import type { CreateStallInput, UpdateStallInput } from "../schemas/stallSchema.ts";
import type { RequestAuditContext } from "../utils/requestContext.ts";

type StallRow = NonNullable<Awaited<ReturnType<StallRepository["findById"]>>>;

export interface StallAuditActor extends RequestAuditContext {
  userId: number;
  role: string;
}

export class StallService {
  private stallRepository: StallRepository;
  private menuItemRepository: MenuItemRepository;
  private auditService: AuditService;

  constructor(
    stallRepository: StallRepository = new StallRepository(),
    menuItemRepository: MenuItemRepository = new MenuItemRepository(),
    auditService: AuditService = new AuditService(),
  ) {
    this.stallRepository = stallRepository;
    this.menuItemRepository = menuItemRepository;
    this.auditService = auditService;
  }

  private toDto(row: StallRow): StallResponseDto {
    const avgRating = Number(row.avgRating);
    return {
      id: row.id,
      ownerId: row.ownerId,
      name: row.name,
      category: row.category,
      location: row.location,
      description: row.description,
      avgRating,
      reviewCount: row.reviewCount,
      isPopular: avgRating >= 4.7,
    };
  }

  async getAllStalls(params: FindAllParams) {
    const { rows, total } = await this.stallRepository.findAll(params);
    return { data: rows.map((row) => this.toDto(row)), total };
  }

  async getStallById(id: number): Promise<StallResponseDto> {
    const row = await this.stallRepository.findById(id);
    if (!row) throw new NotFoundError("Warung tidak ditemukan");
    return this.toDto(row);
  }

  async getStallMenus(id: number): Promise<MenuItemDto[]> {
    const row = await this.stallRepository.findById(id);
    if (!row) throw new NotFoundError("Warung tidak ditemukan");
    return this.menuItemRepository.findByStallId(id);
  }

  async createStall(
    input: CreateStallInput,
    ownerId: number,
    auditActor?: StallAuditActor,
  ): Promise<StallResponseDto> {
    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const created = await this.stallRepository.create({ ...input, ownerId }, tx);
      if (!created) throw new NotFoundError("Warung gagal dibuat");

      await this.auditService.recordAudit(
        {
          userId: auditActor?.userId ?? ownerId,
          action: "CREATE_STALL",
          targetTable: "STALLS",
          targetId: created.id,
          metadata: {
            role: auditActor?.role ?? "owner",
            ip_address: auditActor?.ipAddress ?? "unknown",
            user_agent: auditActor?.userAgent ?? "unknown",
            result: "success",
            name: created.name,
          },
        },
        tx,
      );

      return created;
    });

    return this.toDto(row);
  }

  async updateStall(
    id: number,
    input: UpdateStallInput,
    auditActor?: StallAuditActor,
  ): Promise<StallResponseDto> {
    // Semua field PUT bersifat opsional sesuai spesifikasi. Jika body kosong,
    // kembalikan data saat ini tanpa menjalankan UPDATE dengan SET kosong.
    if (Object.keys(input).length === 0) {
      return this.getStallById(id);
    }

    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const updated = await this.stallRepository.update(id, input, tx);
      if (!updated) throw new NotFoundError("Warung tidak ditemukan");

      if (auditActor) {
        await this.auditService.recordAudit(
          {
            userId: auditActor.userId,
            action: "UPDATE_STALL",
            targetTable: "STALLS",
            targetId: updated.id,
            metadata: {
              role: auditActor.role,
              ip_address: auditActor.ipAddress,
              user_agent: auditActor.userAgent,
              result: "success",
              updatedFields: Object.keys(input),
            },
          },
          tx,
        );
      }

      return updated;
    });

    return this.toDto(row);
  }

  async deleteStall(
    id: number,
    auditActor?: StallAuditActor,
  ): Promise<StallResponseDto> {
    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const deleted = await this.stallRepository.remove(id, tx);
      if (!deleted) throw new NotFoundError("Warung tidak ditemukan");

      if (auditActor) {
        await this.auditService.recordAudit(
          {
            userId: auditActor.userId,
            action: "DELETE_STALL",
            targetTable: "STALLS",
            targetId: deleted.id,
            metadata: {
              role: auditActor.role,
              ip_address: auditActor.ipAddress,
              user_agent: auditActor.userAgent,
              result: "success",
              name: deleted.name,
            },
          },
          tx,
        );
      }

      return deleted;
    });

    return this.toDto(row);
  }
}
