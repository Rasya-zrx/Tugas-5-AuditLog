export interface AuditLogMetadata {
  role?: string;
  ip_address?: string;
  user_agent?: string;
  result?: string;
  [key: string]: unknown;
}

export interface AuditLogItem {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: AuditLogMetadata | null;
  createdAt: string;
}

export interface AuditLogPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AuditLogListResponse {
  status: string;
  data: {
    items: AuditLogItem[];
    pagination: AuditLogPagination;
  };
}

export interface AuditLogDetailResponse {
  status: string;
  data: AuditLogItem;
}

export interface AuditLogQueryParams {
  page?: number;
  pageSize?: number;
  action?: string;
  targetTable?: string;
  targetId?: number;
  userId?: number;
  from?: string;
  to?: string;
}
