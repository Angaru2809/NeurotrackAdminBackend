import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import {
  IInstitutionAdminRepository,
  CreateInstitutionInput,
} from '../../domain/ports/IPlatformRepository.js';
import { IMembershipAdminRepository } from '../../domain/ports/IMembershipAdminRepository.js';
import { NotFoundError } from '../../../../shared/kernel/exceptions/AppError.js';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';
import { AuditAction } from '@prisma/client';

@injectable()
export class CreateInstitutionUseCase {
  constructor(
    @inject(TOKENS.InstitutionAdminRepository) private institutionRepository: IInstitutionAdminRepository,
    @inject(PrismaService) private prisma: PrismaService,
  ) {}

  public async execute(input: CreateInstitutionInput, createdBy: string) {
    const institution = await this.institutionRepository.create({ ...input, createdBy });

    await this.prisma.client.auditLog.create({
      data: {
        institutionId: institution.id,
        userId: createdBy,
        tableName: 'institutions',
        recordId: institution.id,
        action: AuditAction.CREATE,
        newValues: { name: institution.name, status: institution.status },
      },
    });

    return institution;
  }
}

@injectable()
export class UpdateInstitutionStatusUseCase {
  constructor(
    @inject(TOKENS.InstitutionAdminRepository) private institutionRepository: IInstitutionAdminRepository,
    @inject(PrismaService) private prisma: PrismaService,
  ) {}

  public async execute(id: string, status: string, updatedBy: string) {
    const existing = await this.institutionRepository.findById(id);
    if (!existing) throw new NotFoundError('Institution not found');

    const institution = await this.institutionRepository.updateStatus(id, status, updatedBy);

    await this.prisma.client.auditLog.create({
      data: {
        institutionId: id,
        userId: updatedBy,
        tableName: 'institutions',
        recordId: id,
        action: AuditAction.UPDATE,
        oldValues: { status: existing.status },
        newValues: { status },
      },
    });

    return institution;
  }
}

@injectable()
export class AssignDirectorUseCase {
  constructor(@inject(TOKENS.MembershipAdminRepository) private membershipRepository: IMembershipAdminRepository) {}

  public execute(input: Parameters<IMembershipAdminRepository['assignDirector']>[0]) {
    return this.membershipRepository.assignDirector(input);
  }
}
