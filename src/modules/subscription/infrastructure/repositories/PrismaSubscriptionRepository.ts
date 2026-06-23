import { injectable, inject } from 'tsyringe';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';
import {
  ISubscriptionRepository,
  SubscriptionPlanItem,
  InstitutionSubscriptionItem,
  SubscriptionSummary,
  UpsertSubscriptionInput,
} from '../../domain/ports/ISubscriptionRepository.js';
import { NotFoundError } from '../../../../shared/kernel/exceptions/AppError.js';

function toNumber(value: Prisma.Decimal | number): number {
  return typeof value === 'number' ? value : Number(value);
}

function pct(used: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(100, Math.round((used / max) * 100));
}

@injectable()
export class PrismaSubscriptionRepository implements ISubscriptionRepository {
  constructor(@inject(PrismaService) private prisma: PrismaService) {}

  public async getSummary(): Promise<SubscriptionSummary> {
    const client = this.prisma.client;
    const [plans, subscriptions] = await Promise.all([
      client.subscriptionPlan.count({ where: { status: 'active' } }),
      client.institutionSubscription.findMany({
        include: { plan: { select: { priceMonthly: true } } },
      }),
    ]);

    const countByStatus = (status: string) =>
      subscriptions.filter((s) => s.status === status).length;

    const activeSubs = subscriptions.filter((s) => s.status === 'active');
    const estimatedMrr = activeSubs.reduce((sum, s) => sum + toNumber(s.plan.priceMonthly), 0);

    return {
      total_plans: plans,
      active_subscriptions: countByStatus('active'),
      trial_subscriptions: countByStatus('trial'),
      past_due_subscriptions: countByStatus('past_due'),
      cancelled_subscriptions: countByStatus('cancelled'),
      estimated_mrr: estimatedMrr,
    };
  }

  public async listPlans(): Promise<SubscriptionPlanItem[]> {
    const rows = await this.prisma.client.subscriptionPlan.findMany({
      orderBy: { priceMonthly: 'asc' },
    });

    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      price_monthly: toNumber(row.priceMonthly),
      max_students: row.maxStudents,
      max_teachers: row.maxTeachers,
      max_campuses: row.maxCampuses,
      features: Array.isArray(row.featuresJson) ? (row.featuresJson as string[]) : [],
      status: row.status,
    }));
  }

  public async listInstitutionSubscriptions(): Promise<InstitutionSubscriptionItem[]> {
    const rows = await this.prisma.client.institutionSubscription.findMany({
      include: {
        plan: true,
        institution: {
          select: {
            name: true,
            status: true,
            _count: {
              select: {
                students: { where: { deletedAt: null } },
                groupTeachers: { where: { deletedAt: null, status: 'active' } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => {
      const studentCount = row.institution._count.students;
      const teacherCount = row.institution._count.groupTeachers;
      return {
        id: row.id,
        institution_id: row.institutionId,
        institution_name: row.institution.name,
        institution_status: row.institution.status,
        plan_id: row.planId,
        plan_code: row.plan.code,
        plan_name: row.plan.name,
        price_monthly: toNumber(row.plan.priceMonthly),
        status: row.status,
        billing_cycle: row.billingCycle,
        start_date: row.startDate.toISOString().slice(0, 10),
        end_date: row.endDate ? row.endDate.toISOString().slice(0, 10) : null,
        renewal_date: row.renewalDate ? row.renewalDate.toISOString().slice(0, 10) : null,
        student_count: studentCount,
        teacher_count: teacherCount,
        usage_students_pct: pct(studentCount, row.plan.maxStudents),
        usage_teachers_pct: pct(teacherCount, row.plan.maxTeachers),
        notes: row.notes,
      };
    });
  }

  public async upsertSubscription(input: UpsertSubscriptionInput): Promise<InstitutionSubscriptionItem> {
    const institution = await this.prisma.client.institution.findFirst({
      where: { id: input.institutionId, deletedAt: null },
    });
    if (!institution) throw new NotFoundError('Institution not found');

    const plan = await this.prisma.client.subscriptionPlan.findUnique({ where: { id: input.planId } });
    if (!plan) throw new NotFoundError('Plan not found');

    const existing = await this.prisma.client.institutionSubscription.findFirst({
      where: {
        institutionId: input.institutionId,
        status: { in: ['active', 'trial', 'past_due'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    const data = {
      institutionId: input.institutionId,
      planId: input.planId,
      status: input.status ?? 'active',
      billingCycle: input.billingCycle ?? 'monthly',
      startDate: new Date(input.startDate),
      endDate: input.endDate ? new Date(input.endDate) : null,
      renewalDate: input.renewalDate ? new Date(input.renewalDate) : null,
      notes: input.notes,
      updatedBy: input.createdBy,
    };

    if (existing) {
      await this.prisma.client.institutionSubscription.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await this.prisma.client.institutionSubscription.create({
        data: { ...data, createdBy: input.createdBy },
      });
    }

    const list = await this.listInstitutionSubscriptions();
    const item = list.find((s) => s.institution_id === input.institutionId);
    if (!item) throw new NotFoundError('Subscription not found after upsert');
    return item;
  }

  public async updateSubscriptionStatus(
    id: string,
    status: string,
    updatedBy: string,
    renewalDate?: string,
  ): Promise<InstitutionSubscriptionItem> {
    const existing = await this.prisma.client.institutionSubscription.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Subscription not found');

    await this.prisma.client.institutionSubscription.update({
      where: { id },
      data: {
        status,
        renewalDate: renewalDate ? new Date(renewalDate) : existing.renewalDate,
        cancelledAt: status === 'cancelled' ? new Date() : null,
        updatedBy,
      },
    });

    const list = await this.listInstitutionSubscriptions();
    const item = list.find((s) => s.id === id);
    if (!item) throw new NotFoundError('Subscription not found');
    return item;
  }
}
