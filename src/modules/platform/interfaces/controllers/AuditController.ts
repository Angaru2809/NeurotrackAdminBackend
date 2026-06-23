import { Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { AuthenticatedRequest } from '../../../../shared/middleware/AuthMiddleware.js';
import { ListAuditLogsUseCase } from '../../application/use-cases/AuditUseCases.js';

@injectable()
export class AuditController {
  constructor(@inject(ListAuditLogsUseCase) private listAuditLogsUseCase: ListAuditLogsUseCase) {}

  public list = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.listAuditLogsUseCase.execute({
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
        action: req.query.action as string | undefined,
        institutionId: req.query.institution_id as string | undefined,
        search: req.query.search as string | undefined,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };
}
