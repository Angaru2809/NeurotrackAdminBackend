import { injectable, inject } from 'tsyringe';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';
import {
  IPlatformRepository,
  PlatformDashboard,
  InstitutionSummary,
  CreateInstitutionInput,
  IInstitutionAdminRepository,
} from '../../domain/ports/IPlatformRepository.js';

@injectable()
export class PrismaPlatformRepository implements IPlatformRepository {
  constructor(@inject(PrismaService) private prisma: PrismaService) {}

  public async getDashboard(): Promise<PlatformDashboard> {
    const client = this.prisma.client;

    const [institutions, students, teachers, parents, auditLogs] = await Promise.all([
      client.institution.findMany({
        where: { deletedAt: null },
        select: { status: true },
      }),
      client.student.count({ where: { deletedAt: null, status: 'active' } }),
      client.groupTeacher.groupBy({
        by: ['teacherId'],
        where: { deletedAt: null, status: 'active' },
      }),
      client.studentGuardian.groupBy({
        by: ['guardianUserId'],
        where: { deletedAt: null, status: 'active', guardianUserId: { not: null } },
      }),
      client.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          institutionId: true,
          userId: true,
          tableName: true,
          action: true,
          createdAt: true,
        },
      }),
    ]);

    const statusCount = (status: string) =>
      institutions.filter((i) => i.status === status).length;

    return {
      total_institutions: institutions.length,
      active_institutions: statusCount('active'),
      suspended_institutions: statusCount('suspended'),
      trial_institutions: statusCount('trial'),
      total_students: students,
      total_teachers: teachers.length,
      total_parents: parents.length,
      total_directors: 0,
      total_specialists: 0,
      recent_audit_events: auditLogs.map((log) => ({
        id: log.id,
        institution_id: log.institutionId,
        user_id: log.userId,
        table_name: log.tableName,
        action: log.action,
        created_at: log.createdAt.toISOString(),
      })),
      last_logins: { director: null, teacher: null, specialist: null },
    };
  }

  public async listInstitutions(): Promise<InstitutionSummary[]> {
    const rows = await this.prisma.client.institution.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        nit: true,
        email: true,
        phone: true,
        logoUrl: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            students: { where: { deletedAt: null } },
            groupTeachers: { where: { deletedAt: null, status: 'active' } },
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      nit: row.nit,
      email: row.email,
      phone: row.phone,
      logo_url: row.logoUrl,
      status: row.status,
      student_count: row._count.students,
      teacher_count: row._count.groupTeachers,
      created_at: row.createdAt.toISOString(),
    }));
  }
}

@injectable()
export class PrismaInstitutionAdminRepository implements IInstitutionAdminRepository {
  constructor(@inject(PrismaService) private prisma: PrismaService) {}

  public async create(input: CreateInstitutionInput): Promise<InstitutionSummary> {
    const row = await this.prisma.client.institution.create({
      data: {
        name: input.name,
        nit: input.nit,
        email: input.email,
        phone: input.phone,
        logoUrl: input.logoUrl,
        status: input.status ?? 'trial',
        createdBy: input.createdBy,
      },
      select: {
        id: true,
        name: true,
        nit: true,
        email: true,
        phone: true,
        logoUrl: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      id: row.id,
      name: row.name,
      nit: row.nit,
      email: row.email,
      phone: row.phone,
      logo_url: row.logoUrl,
      status: row.status,
      student_count: 0,
      teacher_count: 0,
      created_at: row.createdAt.toISOString(),
    };
  }

  public async updateStatus(id: string, status: string, updatedBy?: string): Promise<InstitutionSummary> {
    const row = await this.prisma.client.institution.update({
      where: { id },
      data: { status, updatedBy },
      select: {
        id: true,
        name: true,
        nit: true,
        email: true,
        phone: true,
        logoUrl: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            students: { where: { deletedAt: null } },
            groupTeachers: { where: { deletedAt: null, status: 'active' } },
          },
        },
      },
    });

    return {
      id: row.id,
      name: row.name,
      nit: row.nit,
      email: row.email,
      phone: row.phone,
      logo_url: row.logoUrl,
      status: row.status,
      student_count: row._count.students,
      teacher_count: row._count.groupTeachers,
      created_at: row.createdAt.toISOString(),
    };
  }

  public async findById(id: string): Promise<InstitutionSummary | null> {
    const row = await this.prisma.client.institution.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        name: true,
        nit: true,
        email: true,
        phone: true,
        logoUrl: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            students: { where: { deletedAt: null } },
            groupTeachers: { where: { deletedAt: null, status: 'active' } },
          },
        },
      },
    });

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      nit: row.nit,
      email: row.email,
      phone: row.phone,
      logo_url: row.logoUrl,
      status: row.status,
      student_count: row._count.students,
      teacher_count: row._count.groupTeachers,
      created_at: row.createdAt.toISOString(),
    };
  }
}
