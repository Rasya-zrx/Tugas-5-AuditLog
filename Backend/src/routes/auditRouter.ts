import { Router } from 'express';
import { AuditController } from '../controllers/auditController.ts';
import { authenticate, authorize } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import { auditIdParamSchema, auditQuerySchema } from '../schemas/auditSchema.ts';

const auditRouter = Router();
const auditController = new AuditController();

auditRouter.use(authenticate, authorize('admin'));

auditRouter.get(
  '/',
  validate(auditQuerySchema, 'query'),
  auditController.getAuditLogs,
);

auditRouter.get(
  '/:id',
  validate(auditIdParamSchema, 'params'),
  auditController.getAuditLogById,
);

export { auditRouter };
