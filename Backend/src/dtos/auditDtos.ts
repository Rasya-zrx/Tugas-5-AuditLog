export interface CreateAuditLogDto {
  userId: number;
  action: string;
  targetTable: string;
  targetId: number;
  metadata?: Record<string, unknown> | null;
}

export interface AuditLogResponseDto {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogPaginationDto {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AuditLogListResponseDto {
  items: AuditLogResponseDto[];
  pagination: AuditLogPaginationDto;
}
