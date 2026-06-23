import { injectable, inject } from 'tsyringe';
import { AuditAction } from '@prisma/client';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';
import { UserModel } from '../../../../shared/database/mongodb/models/UserModel.js';
import {
  IAuditRepository,
  ListAuditFilters,
  PaginatedAuditLogs,
  LastLoginsByRole,
  LastLoginSummary,
  AuditLogDetail,
} from '../../domain/ports/IAuditRepository.js';

const DIRECTOR_ROLES = new Set(['ADMIN']);
const TEACHER_ROLES = new Set(['TEACHER']);
const SPECIALIST_ROLES = new Set(['SPECIALIST', 'PSYCHOLOGIST']);

@injectable()
export class PrismaAuditRepository implements IAuditRepository {
  constructor(@inject(PrismaService) private prisma: PrismaService) {}

  public async listAuditLogs(filters: ListAuditFilters): Promise<PaginatedAuditLogs> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (filters.action) where.action = filters.action as AuditAction;
    if (filters.institutionId) where.institutionId = filters.institutionId;

    const [rows, total] = await Promise.all([
      this.prisma.client.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          institutionId: true,
          userId: true,
          tableName: true,
          action: true,
          ipAddress: true,
          userAgent: true,
          createdAt: true,
        },
      }),
      this.prisma.client.auditLog.count({ where }),
    ]);

    const institutionIds = [...new Set(rows.map((r) => r.institutionId).filter(Boolean))] as string[];
    const userIds = [...new Set(rows.map((r) => r.userId).filter(Boolean))] as string[];

    const [institutions, users] = await Promise.all([
      institutionIds.length
        ? this.prisma.client.institution.findMany({
            where: { id: { in: institutionIds } },
            select: { id: true, name: true },
          })
        : [],
      userIds.length ? UserModel.find({ id: { $in: userIds } }).lean() : [],
    ]);

    const institutionMap = new Map(institutions.map((i) => [i.id, i.name]));
    const userMap = new Map(
      users.map((u) => [u.id, { name: `${u.firstName} ${u.lastName}`.trim(), role: u.role }]),
    );

    let items: AuditLogDetail[] = rows.map((row) => {
      const user = row.userId ? userMap.get(row.userId) : undefined;
      return {
        id: row.id,
        institution_id: row.institutionId,
        institution_name: row.institutionId ? institutionMap.get(row.institutionId) ?? null : null,
        user_id: row.userId,
        user_name: user?.name ?? null,
        user_role: user?.role ?? null,
        table_name: row.tableName,
        action: row.action,
        ip_address: row.ipAddress,
        user_agent: row.userAgent,
        created_at: row.createdAt.toISOString(),
      };
    });

    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (item) =>
          item.user_name?.toLowerCase().includes(q) ||
          item.institution_name?.toLowerCase().includes(q) ||
          item.action.toLowerCase().includes(q) ||
          item.table_name.toLowerCase().includes(q),
      );
    }

    return { items, total: filters.search ? items.length : total, page, limit };
  }

  public async getLastLoginsByRole(): Promise<LastLoginsByRole> {
    const loginLogs = await this.prisma.client.auditLog.findMany({
      where: { action: AuditAction.LOGIN },
      orderBy: { createdAt: 'desc' },
      take: 300,
      select: {
        userId: true,
        institutionId: true,
        createdAt: true,
      },
    });

    const userIds = [...new Set(loginLogs.map((l) => l.userId).filter(Boolean))] as string[];
    if (userIds.length === 0) {
      return { director: null, teacher: null, specialist: null };
    }

    const users = await UserModel.find({ id: { $in: userIds } }).lean();
    const userRoleMap = new Map(users.map((u) => [u.id, u]));

    const institutionIds = [...new Set(loginLogs.map((l) => l.institutionId).filter(Boolean))] as string[];
    const institutions = institutionIds.length
      ? await this.prisma.client.institution.findMany({
          where: { id: { in: institutionIds } },
          select: { id: true, name: true },
        })
      : [];
    const institutionMap = new Map(institutions.map((i) => [i.id, i.name]));

    const pickForRole = (roleSet: Set<string>): LastLoginSummary | null => {
      for (const log of loginLogs) {
        if (!log.userId) continue;
        const user = userRoleMap.get(log.userId);
        if (!user || !roleSet.has(user.role)) continue;
        return {
          user_id: user.id,
          user_name: `${user.firstName} ${user.lastName}`.trim(),
          user_role: user.role,
          institution_id: log.institutionId,
          institution_name: log.institutionId ? institutionMap.get(log.institutionId) ?? null : null,
          logged_at: log.createdAt.toISOString(),
        };
      }
      return null;
    };

    return {
      director: pickForRole(DIRECTOR_ROLES),
      teacher: pickForRole(TEACHER_ROLES),
      specialist: pickForRole(SPECIALIST_ROLES),
    };
  }
}
