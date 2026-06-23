import { Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { z } from 'zod';
import { AuthenticatedRequest } from '../../../../shared/middleware/AuthMiddleware.js';
import { ValidationError } from '../../../../shared/kernel/exceptions/AppError.js';
import {
  GetSubscriptionSummaryUseCase,
  ListSubscriptionPlansUseCase,
  ListInstitutionSubscriptionsUseCase,
  UpsertInstitutionSubscriptionUseCase,
  UpdateSubscriptionStatusUseCase,
} from '../../application/use-cases/SubscriptionUseCases.js';

@injectable()
export class SubscriptionController {
  constructor(
    @inject(GetSubscriptionSummaryUseCase) private summaryUseCase: GetSubscriptionSummaryUseCase,
    @inject(ListSubscriptionPlansUseCase) private listPlansUseCase: ListSubscriptionPlansUseCase,
    @inject(ListInstitutionSubscriptionsUseCase) private listSubsUseCase: ListInstitutionSubscriptionsUseCase,
    @inject(UpsertInstitutionSubscriptionUseCase) private upsertUseCase: UpsertInstitutionSubscriptionUseCase,
    @inject(UpdateSubscriptionStatusUseCase) private updateStatusUseCase: UpdateSubscriptionStatusUseCase,
  ) {}

  public getSummary = async (_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.summaryUseCase.execute();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  public listPlans = async (_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.listPlansUseCase.execute();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  public listSubscriptions = async (_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.listSubsUseCase.execute();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  public upsertSubscription = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        institution_id: z.string().uuid(),
        plan_id: z.string().uuid(),
        status: z.enum(['active', 'trial', 'past_due', 'cancelled']).optional(),
        billing_cycle: z.enum(['monthly', 'annual']).optional(),
        start_date: z.string().min(1),
        end_date: z.string().optional(),
        renewal_date: z.string().optional(),
        notes: z.string().optional(),
      });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const data = await this.upsertUseCase.execute({
        institutionId: validation.data.institution_id,
        planId: validation.data.plan_id,
        status: validation.data.status,
        billingCycle: validation.data.billing_cycle,
        startDate: validation.data.start_date,
        endDate: validation.data.end_date,
        renewalDate: validation.data.renewal_date,
        notes: validation.data.notes,
        createdBy: req.user!.userId,
      });

      res.status(200).json({ success: true, message: 'Subscription saved', data });
    } catch (error) {
      next(error);
    }
  };

  public updateStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        status: z.enum(['active', 'trial', 'past_due', 'cancelled']),
        renewal_date: z.string().optional(),
      });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const data = await this.updateStatusUseCase.execute(
        req.params.id,
        validation.data.status,
        req.user!.userId,
        validation.data.renewal_date,
      );

      res.status(200).json({ success: true, message: 'Subscription updated', data });
    } catch (error) {
      next(error);
    }
  };
}
