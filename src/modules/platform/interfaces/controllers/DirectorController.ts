import { Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { z } from 'zod';
import { AuthenticatedRequest } from '../../../../shared/middleware/AuthMiddleware.js';
import { ValidationError } from '../../../../shared/kernel/exceptions/AppError.js';
import {
  ListDirectorsUseCase,
  CreateDirectorUseCase,
  UpdateDirectorUseCase,
  DeactivateDirectorUseCase,
  ResendDirectorInvitationUseCase,
} from '../../application/use-cases/DirectorAdminUseCases.js';

@injectable()
export class DirectorController {
  constructor(
    @inject(ListDirectorsUseCase) private listDirectorsUseCase: ListDirectorsUseCase,
    @inject(CreateDirectorUseCase) private createDirectorUseCase: CreateDirectorUseCase,
    @inject(UpdateDirectorUseCase) private updateDirectorUseCase: UpdateDirectorUseCase,
    @inject(DeactivateDirectorUseCase) private deactivateDirectorUseCase: DeactivateDirectorUseCase,
    @inject(ResendDirectorInvitationUseCase) private resendInvitationUseCase: ResendDirectorInvitationUseCase,
  ) {}

  public list = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.listDirectorsUseCase.execute({
        institutionId: req.query.institution_id as string | undefined,
        search: req.query.search as string | undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  public create = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        institution_id: z.string().uuid(),
        email: z.string().email(),
        first_name: z.string().min(2),
        last_name: z.string().min(2),
        password: z.string().min(8),
        phone: z.string().optional(),
      });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const assignment = await this.createDirectorUseCase.execute({
        institutionId: validation.data.institution_id,
        email: validation.data.email,
        firstName: validation.data.first_name,
        lastName: validation.data.last_name,
        password: validation.data.password,
        phone: validation.data.phone,
        assignedBy: req.user!.userId,
      });

      const list = await this.listDirectorsUseCase.execute({
        institutionId: validation.data.institution_id,
        search: validation.data.email,
        limit: 1,
      });

      res.status(201).json({
        success: true,
        message: 'Director creado',
        data: list.items[0] ?? assignment,
      });
    } catch (error) {
      next(error);
    }
  };

  public update = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        first_name: z.string().min(2).optional(),
        last_name: z.string().min(2).optional(),
        phone: z.string().optional(),
      });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const data = await this.updateDirectorUseCase.execute(
        req.params.userId,
        {
          firstName: validation.data.first_name,
          lastName: validation.data.last_name,
          phone: validation.data.phone,
        },
        req.user!.userId,
      );

      res.status(200).json({ success: true, message: 'Director actualizado', data });
    } catch (error) {
      next(error);
    }
  };

  public deactivate = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.deactivateDirectorUseCase.execute(req.params.userId, req.user!.userId);
      res.status(200).json({ success: true, message: 'Director desactivado' });
    } catch (error) {
      next(error);
    }
  };

  public resendInvitation = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.resendInvitationUseCase.execute(req.params.userId, req.user!.userId);
      res.status(200).json({ success: true, message: data.message, data });
    } catch (error) {
      next(error);
    }
  };
}
