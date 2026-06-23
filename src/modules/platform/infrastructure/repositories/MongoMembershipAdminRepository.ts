import { v4 as uuidv4 } from 'uuid';
import { injectable, inject } from 'tsyringe';
import { AuditAction } from '@prisma/client';
import { BcryptPasswordHasher } from '../../../../shared/security/BcryptPasswordHasher.js';
import {
  IMembershipAdminRepository,
  AssignDirectorInput,
  DirectorAssignmentResult,
  ListDirectorsFilters,
  PaginatedDirectors,
  DirectorSummary,
  UpdateDirectorInput,
} from '../../domain/ports/IMembershipAdminRepository.js';
import { UserModel, IUserDocument } from '../../../../shared/database/mongodb/models/UserModel.js';
import { UserInstitutionMembershipModel } from '../../../../shared/database/mongodb/models/UserInstitutionMembershipModel.js';
import { ConflictError, NotFoundError } from '../../../../shared/kernel/exceptions/AppError.js';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';

type MembershipLean = {
  id: string;
  userId: string;
  institutionId: string;
  role: string;
  status: string;
  createdAt?: Date;
};

@injectable()
export class MongoMembershipAdminRepository implements IMembershipAdminRepository {
  constructor(
    @inject(BcryptPasswordHasher) private passwordHasher: BcryptPasswordHasher,
    @inject(PrismaService) private prisma: PrismaService,
  ) {}

  public async countActiveByRole(role: string): Promise<number> {
    return UserInstitutionMembershipModel.countDocuments({ role, status: 'ACTIVE' });
  }

  public async countActiveByRoles(roles: string[]): Promise<number> {
    return UserInstitutionMembershipModel.countDocuments({ role: { $in: roles }, status: 'ACTIVE' });
  }

  public async assignDirector(input: AssignDirectorInput): Promise<DirectorAssignmentResult> {
    const institution = await this.prisma.client.institution.findFirst({
      where: { id: input.institutionId, deletedAt: null },
    });
    if (!institution) throw new ConflictError('Institution not found');

    const email = input.email.trim().toLowerCase();
    let user = await UserModel.findOne({ email }).lean<IUserDocument>();

    if (!user) {
      const userId = uuidv4();
      const passwordHash = await this.passwordHasher.hash(input.password);
      await UserModel.create({
        id: userId,
        email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        role: 'ADMIN',
        isActive: true,
      });
      user = await UserModel.findOne({ id: userId }).lean<IUserDocument>();
    }

    if (!user) throw new ConflictError('Could not create director user');

    const membershipId = uuidv4();
    await UserInstitutionMembershipModel.findOneAndUpdate(
      { userId: user.id, institutionId: input.institutionId, role: 'ADMIN' },
      {
        $set: {
          id: membershipId,
          userId: user.id,
          institutionId: input.institutionId,
          role: 'ADMIN',
          status: 'ACTIVE',
          delegations: [],
        },
      },
      { upsert: true, new: true },
    );

    await this.prisma.client.auditLog.create({
      data: {
        institutionId: input.institutionId,
        userId: input.assignedBy,
        tableName: 'user_institution_memberships',
        recordId: membershipId,
        action: AuditAction.CREATE,
        newValues: { directorUserId: user.id, email },
      },
    });

    return {
      user_id: user.id,
      membership_id: membershipId,
      institution_id: input.institutionId,
      email,
      first_name: user.firstName,
      last_name: user.lastName,
    };
  }

  public async listDirectors(filters: ListDirectorsFilters): Promise<PaginatedDirectors> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 20));

    const membershipQuery: Record<string, unknown> = { role: 'ADMIN' };
    if (filters.institutionId) membershipQuery.institutionId = filters.institutionId;

    const memberships = await UserInstitutionMembershipModel.find(membershipQuery)
      .sort({ createdAt: -1 })
      .lean<MembershipLean[]>();

    const userIds = [...new Set(memberships.map((m) => m.userId))];
    const users = await UserModel.find({ id: { $in: userIds }, role: 'ADMIN' }).lean();
    const userMap = new Map(users.map((u) => [u.id, u]));

    const institutionIds = [...new Set(memberships.map((m) => m.institutionId))];
    const institutions = await this.prisma.client.institution.findMany({
      where: { id: { in: institutionIds }, deletedAt: null },
      select: { id: true, name: true },
    });
    const institutionMap = new Map(institutions.map((i) => [i.id, i.name]));

    const loginMap = await this.getLastLoginMap(userIds);

    let items: DirectorSummary[] = memberships
      .filter((m) => userMap.has(m.userId))
      .map((m) => {
        const user = userMap.get(m.userId)!;
        return {
          user_id: user.id,
          membership_id: m.id,
          institution_id: m.institutionId,
          institution_name: institutionMap.get(m.institutionId) ?? '—',
          email: user.email,
          first_name: user.firstName,
          last_name: user.lastName,
          phone: user.phone ?? null,
          membership_status: m.status,
          is_active: user.isActive,
          last_login_at: loginMap.get(user.id) ?? null,
          created_at: m.createdAt?.toISOString() ?? new Date().toISOString(),
        };
      });

    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (d) =>
          d.email.toLowerCase().includes(q) ||
          d.first_name.toLowerCase().includes(q) ||
          d.last_name.toLowerCase().includes(q) ||
          d.institution_name.toLowerCase().includes(q),
      );
    }

    const total = items.length;
    const skip = (page - 1) * limit;
    items = items.slice(skip, skip + limit);

    return { items, total, page, limit };
  }

  public async updateDirector(
    userId: string,
    input: UpdateDirectorInput,
    updatedBy: string,
  ): Promise<DirectorSummary> {
    const user = await UserModel.findOne({ id: userId, role: 'ADMIN' });
    if (!user) throw new NotFoundError('Director not found');

    if (input.firstName) user.firstName = input.firstName;
    if (input.lastName) user.lastName = input.lastName;
    if (input.phone !== undefined) user.phone = input.phone;
    await user.save();

    await this.prisma.client.auditLog.create({
      data: {
        userId: updatedBy,
        tableName: 'users',
        recordId: userId,
        action: AuditAction.UPDATE,
        newValues: { firstName: input.firstName, lastName: input.lastName, phone: input.phone },
      },
    });

    const membership = await UserInstitutionMembershipModel.findOne({ userId, role: 'ADMIN' }).lean<MembershipLean>();
    if (!membership) throw new NotFoundError('Director membership not found');

    const institution = await this.prisma.client.institution.findFirst({
      where: { id: membership.institutionId },
      select: { name: true },
    });

    const loginMap = await this.getLastLoginMap([userId]);

    return {
      user_id: user.id,
      membership_id: membership.id,
      institution_id: membership.institutionId,
      institution_name: institution?.name ?? '—',
      email: user.email,
      first_name: user.firstName,
      last_name: user.lastName,
      phone: user.phone ?? null,
      membership_status: membership.status,
      is_active: user.isActive,
      last_login_at: loginMap.get(userId) ?? null,
      created_at: membership.createdAt?.toISOString() ?? new Date().toISOString(),
    };
  }

  public async deactivateDirector(userId: string, deactivatedBy: string): Promise<void> {
    const user = await UserModel.findOne({ id: userId, role: 'ADMIN' });
    if (!user) throw new NotFoundError('Director not found');

    user.isActive = false;
    await user.save();

    await UserInstitutionMembershipModel.updateMany(
      { userId, role: 'ADMIN' },
      { $set: { status: 'INACTIVE' } },
    );

    await this.prisma.client.auditLog.create({
      data: {
        userId: deactivatedBy,
        tableName: 'users',
        recordId: userId,
        action: AuditAction.UPDATE,
        newValues: { isActive: false, membershipStatus: 'INACTIVE' },
      },
    });
  }

  public async resendDirectorInvitation(userId: string, resentBy: string): Promise<{ message: string }> {
    const user = await UserModel.findOne({ id: userId, role: 'ADMIN' });
    if (!user) throw new NotFoundError('Director not found');

    const membership = await UserInstitutionMembershipModel.findOne({ userId, role: 'ADMIN' });
    if (!membership) throw new NotFoundError('Director membership not found');

    await this.prisma.client.auditLog.create({
      data: {
        institutionId: membership.institutionId,
        userId: resentBy,
        tableName: 'users',
        recordId: userId,
        action: AuditAction.UPDATE,
        newValues: { invitation_resent: true, email: user.email },
      },
    });

    return { message: 'Invitación registrada para envío al correo del director' };
  }

  private async getLastLoginMap(userIds: string[]): Promise<Map<string, string>> {
    if (userIds.length === 0) return new Map();

    const logs = await this.prisma.client.auditLog.findMany({
      where: { userId: { in: userIds }, action: AuditAction.LOGIN },
      orderBy: { createdAt: 'desc' },
      select: { userId: true, createdAt: true },
    });

    const map = new Map<string, string>();
    for (const log of logs) {
      if (log.userId && !map.has(log.userId)) {
        map.set(log.userId, log.createdAt.toISOString());
      }
    }
    return map;
  }
}
