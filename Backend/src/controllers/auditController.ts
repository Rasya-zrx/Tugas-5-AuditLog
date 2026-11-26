import type { Request, Response } from 'express';
import { AuditService } from '../services/auditService.ts';
import { getValidated } from '../middlewares/validate.ts';
import type { AuditIdParam, AuditQueryInput } from '../schemas/auditSchema.ts';

export class AuditController {
  private auditService: AuditService;

  constructor(auditService: AuditService = new AuditService()) {
    this.auditService = auditService;
  }

  getAuditLogs = async (_req: Request, res: Response): Promise<void> => {
    const query = getValidated<AuditQueryInput>(res, 'query');
    const data = await this.auditService.getAuditLogs(query);

    res.status(200).json({
      status: 'success',
      data,
    });
  };

  getAuditLogById = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<AuditIdParam>(res, 'params');
    const data = await this.auditService.getAuditLogById(id);

    res.status(200).json({
      status: 'success',
      data,
    });
  };
}
