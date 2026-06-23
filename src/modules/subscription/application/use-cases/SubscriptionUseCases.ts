import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import { ISubscriptionRepository, UpsertSubscriptionInput } from '../../domain/ports/ISubscriptionRepository.js';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';
import { AuditAction } from '@prisma/client';

@injectable()
export class GetSubscriptionSummaryUseCase {
  constructor(@inject(TOKENS.SubscriptionRepository) private repo: ISubscriptionRepository) {}

  execute() {
    return this.repo.getSummary();
  }
}

@injectable()
export class ListSubscriptionPlansUseCase {
  constructor(@inject(TOKENS.SubscriptionRepository) private repo: ISubscriptionRepository) {}

  execute() {
    return this.repo.listPlans();
  }
}

@injectable()
export class ListInstitutionSubscriptionsUseCase {
  constructor(@inject(TOKENS.SubscriptionRepository) private repo: ISubscriptionRepository) {}

  execute() {
    return this.repo.listInstitutionSubscriptions();
  }
}

@injectable()
export class UpsertInstitutionSubscriptionUseCase {
  constructor(
    @inject(TOKENS.SubscriptionRepository) private repo: ISubscriptionRepository,
    @inject(PrismaService) private prisma: PrismaService,
  ) {}

  async execute(input: UpsertSubscriptionInput) {
    const result = await this.repo.upsertSubscription(input);

    await this.prisma.client.auditLog.create({
      data: {
        institutionId: input.institutionId,
        userId: input.createdBy,
        tableName: 'institution_subscriptions',
        recordId: result.id,
        action: AuditAction.CREATE,
        newValues: { plan_id: input.planId, status: input.status ?? 'active' },
      },
    });

    return result;
  }
}

@injectable()
export class UpdateSubscriptionStatusUseCase {
  constructor(
    @inject(TOKENS.SubscriptionRepository) private repo: ISubscriptionRepository,
    @inject(PrismaService) private prisma: PrismaService,
  ) {}

  async execute(id: string, status: string, updatedBy: string, renewalDate?: string) {
    const result = await this.repo.updateSubscriptionStatus(id, status, updatedBy, renewalDate);

    await this.prisma.client.auditLog.create({
      data: {
        institutionId: result.institution_id,
        userId: updatedBy,
        tableName: 'institution_subscriptions',
        recordId: id,
        action: AuditAction.UPDATE,
        newValues: { status, renewal_date: renewalDate },
      },
    });

    return result;
  }
}
