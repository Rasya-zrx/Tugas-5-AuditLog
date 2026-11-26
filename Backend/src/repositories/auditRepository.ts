import { and, count, desc, eq, gte, lte, type SQL } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { auditLogs, users } from '../db/schema.ts';
import type { AuditQueryInput } from '../schemas/auditSchema.ts';

export interface CreateAuditLogInput {
  userId: number;
  action: string;
  targetTable: string;
  targetId: number;
  metadata?: string | null;
}

type DbInstance = Awaited<ReturnType<typeof getDb>>;
export type DbExecutor = Pick<DbInstance, 'select' | 'insert' | 'update' | 'delete'>;

export class AuditRepository {
  async findAll(params: AuditQueryInput) {
    const db = await getDb();
    const conditions: SQL[] = [];

    if (params.action) {
      conditions.push(eq(auditLogs.action, params.action));
    }
    if (params.targetTable) {
      conditions.push(eq(auditLogs.targetTable, params.targetTable));
    }
    if (params.targetId !== undefined) {
      conditions.push(eq(auditLogs.targetId, params.targetId));
    }
    if (params.userId !== undefined) {
      conditions.push(eq(auditLogs.userId, params.userId));
    }
    if (params.from) {
      const fromDate = new Date(`${params.from}T00:00:00.000Z`);
      conditions.push(gte(auditLogs.createdAt, fromDate));
    }
    if (params.to) {
      const toDate = new Date(`${params.to}T23:59:59.999Z`);
      conditions.push(lte(auditLogs.createdAt, toDate));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (params.page - 1) * params.pageSize;

    const rows = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        targetTable: auditLogs.targetTable,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.userId, users.id))
      .where(where)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .offset(offset)
      .fetch(params.pageSize);

    const totals = await db
      .select({ total: count() })
      .from(auditLogs)
      .where(where);

    return {
      rows,
      total: Number(totals[0]?.total ?? 0),
    };
  }

  async findById(id: number) {
    const db = await getDb();

    const rows = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        targetTable: auditLogs.targetTable,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.userId, users.id))
      .where(eq(auditLogs.id, id));

    return rows[0];
  }

  async create(input: CreateAuditLogInput, executor?: DbExecutor) {
    const db = executor ?? (await getDb());

    const rows = await db
      .insert(auditLogs)
      .output()
      .values({
        userId: input.userId,
        action: input.action,
        targetTable: input.targetTable,
        targetId: input.targetId,
        metadata: input.metadata ?? null,
        createdAt: new Date(),
      });

    return rows[0];
  }
}
