import type { Request } from "express";

export interface RequestAuditContext {
  ipAddress: string;
  userAgent: string;
}

export function getRequestAuditContext(req: Request): RequestAuditContext {
  const forwarded = req.headers["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === "string"
      ? forwarded.split(",")[0]?.trim()
      : undefined;

  const ipAddress = forwardedIp || req.ip || req.socket?.remoteAddress || "unknown";
  const userAgent = req.get("user-agent") || "unknown";

  return { ipAddress, userAgent };
}
