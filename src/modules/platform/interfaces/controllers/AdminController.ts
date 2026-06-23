import { Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { z } from 'zod';
import { GetPlatformDashboardUseCase } from '../../application/use-cases/GetPlatformDashboardUseCase.js';
import { ListInstitutionsUseCase } from '../../application/use-cases/GetPlatformDashboardUseCase.js';
import {
  CreateInstitutionUseCase,
  UpdateInstitutionStatusUseCase,
  AssignDirectorUseCase,
} from '../../application/use-cases/InstitutionAdminUseCases.js';
import { AuthenticatedRequest } from '../../../../shared/middleware/AuthMiddleware.js';
import { ValidationError } from '../../../../shared/kernel/exceptions/AppError.js';

@injectable()
export class AdminController {
  constructor(
    @inject(GetPlatformDashboardUseCase) private dashboardUseCase: GetPlatformDashboardUseCase,
    @inject(ListInstitutionsUseCase) private listInstitutionsUseCase: ListInstitutionsUseCase,
    @inject(CreateInstitutionUseCase) private createInstitutionUseCase: CreateInstitutionUseCase,
    @inject(UpdateInstitutionStatusUseCase) private updateStatusUseCase: UpdateInstitutionStatusUseCase,
    @inject(AssignDirectorUseCase) private assignDirectorUseCase: AssignDirectorUseCase,
  ) {}

  public getDashboard = async (_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.dashboardUseCase.execute();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  public listInstitutions = async (_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.listInstitutionsUseCase.execute();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  public createInstitution = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        name: z.string().min(2),
        nit: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        logo_url: z.string().url().optional(),
        status: z.enum(['active', 'suspended', 'trial']).optional(),
      });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const data = await this.createInstitutionUseCase.execute(
        {
          name: validation.data.name,
          nit: validation.data.nit,
          email: validation.data.email,
          phone: validation.data.phone,
          logoUrl: validation.data.logo_url,
          status: validation.data.status,
        },
        req.user!.userId,
      );
      res.status(201).json({ success: true, message: 'Institution created', data });
    } catch (error) {
      next(error);
    }
  };

  public updateInstitutionStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const schema = z.object({ status: z.enum(['active', 'suspended', 'trial']) });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const data = await this.updateStatusUseCase.execute(
        req.params.id,
        validation.data.status,
        req.user!.userId,
      );
      res.status(200).json({ success: true, message: 'Status updated', data });
    } catch (error) {
      next(error);
    }
  };

  public assignDirector = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        email: z.string().email(),
        first_name: z.string().min(2),
        last_name: z.string().min(2),
        password: z.string().min(8),
        phone: z.string().optional(),
      });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const data = await this.assignDirectorUseCase.execute({
        institutionId: req.params.id,
        email: validation.data.email,
        firstName: validation.data.first_name,
        lastName: validation.data.last_name,
        password: validation.data.password,
        phone: validation.data.phone,
        assignedBy: req.user!.userId,
      });

      res.status(201).json({ success: true, message: 'Director assigned', data });
    } catch (error) {
      next(error);
    }
  };
}
