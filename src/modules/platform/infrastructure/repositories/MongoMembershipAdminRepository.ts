import { v4 as uuidv4 } from 'uuid';
import { injectable, inject } from 'tsyringe';
import { BcryptPasswordHasher } from '../../../../shared/security/BcryptPasswordHasher.js';
import {
  IMembershipAdminRepository,
  AssignDirectorInput,
  DirectorAssignmentResult,
} from '../../domain/ports/IMembershipAdminRepository.js';
import { UserModel, IUserDocument } from '../../../../shared/database/mongodb/models/UserModel.js';
import { UserInstitutionMembershipModel } from '../../../../shared/database/mongodb/models/UserInstitutionMembershipModel.js';
import { ConflictError } from '../../../../shared/kernel/exceptions/AppError.js';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';

@injectable()
export class MongoMembershipAdminRepository implements IMembershipAdminRepository {
  constructor(
    @inject(BcryptPasswordHasher) private passwordHasher: BcryptPasswordHasher,
    @inject(PrismaService) private prisma: PrismaService,
  ) {}

  public async countActiveByRole(role: string): Promise<number> {
    return UserInstitutionMembershipModel.countDocuments({ role, status: 'ACTIVE' });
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
        action: 'CREATE',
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
}
