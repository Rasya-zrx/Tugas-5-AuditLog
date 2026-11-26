import api from "./axios";
import type {
  AuditLogDetailResponse,
  AuditLogListResponse,
  AuditLogQueryParams,
} from "../types/audit";

export const getAuditLogs = async (
  params?: AuditLogQueryParams
): Promise<AuditLogListResponse> => {
  const cleanParams: Record<string, string | number> = {};
  if (params) {
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.pageSize !== undefined) cleanParams.pageSize = params.pageSize;
    if (params.action?.trim()) cleanParams.action = params.action.trim();
    if (params.targetTable?.trim()) cleanParams.targetTable = params.targetTable.trim();
    if (params.targetId !== undefined) cleanParams.targetId = params.targetId;
    if (params.userId !== undefined) cleanParams.userId = params.userId;
    if (params.from?.trim()) cleanParams.from = params.from.trim();
    if (params.to?.trim()) cleanParams.to = params.to.trim();
  }

  const response = await api.get<AuditLogListResponse>("/audit-logs", {
    params: cleanParams,
  });
  return response.data;
};

export const getAuditLogById = async (
  id: number
): Promise<AuditLogDetailResponse> => {
  const response = await api.get<AuditLogDetailResponse>(`/audit-logs/${id}`);
  return response.data;
};
