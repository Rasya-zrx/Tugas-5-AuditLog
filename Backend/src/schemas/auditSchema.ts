import { z } from "zod";

function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const dateStringSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, {
    message: "Format tanggal harus YYYY-MM-DD dan merupakan tanggal kalender yang valid",
  });

export const auditIdParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: "id harus berupa angka" })
    .int("id harus bilangan bulat")
    .positive("id harus bilangan bulat positif"),
});

export const auditQuerySchema = z
  .object({
    page: z.coerce
      .number({ invalid_type_error: "page harus berupa angka" })
      .int("page harus bilangan bulat")
      .min(1, "page minimal 1")
      .default(1),
    pageSize: z.coerce
      .number({ invalid_type_error: "pageSize harus berupa angka" })
      .int("pageSize harus bilangan bulat")
      .min(1, "pageSize minimal 1")
      .max(100, "pageSize maksimal 100")
      .default(20),
    action: z
      .string()
      .trim()
      .min(1, "action tidak boleh kosong")
      .max(50, "action maksimal 50 karakter")
      .optional(),
    targetTable: z
      .string()
      .trim()
      .min(1, "targetTable tidak boleh kosong")
      .max(50, "targetTable maksimal 50 karakter")
      .optional(),
    targetId: z.coerce
      .number({ invalid_type_error: "targetId harus berupa angka" })
      .int("targetId harus bilangan bulat")
      .positive("targetId harus bilangan bulat positif")
      .optional(),
    userId: z.coerce
      .number({ invalid_type_error: "userId harus berupa angka" })
      .int("userId harus bilangan bulat")
      .positive("userId harus bilangan bulat positif")
      .optional(),
    from: dateStringSchema.optional(),
    to: dateStringSchema.optional(),
  })
  .strict({ message: "Parameter query tidak dikenal" })
  .refine((data) => !(data.from && data.to && data.from > data.to), {
    message: "from tidak boleh lebih besar dari to",
    path: ["from"],
  });

export type AuditIdParam = z.infer<typeof auditIdParamSchema>;
export type AuditQueryInput = z.infer<typeof auditQuerySchema>;
