import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import { IPlatformRepository } from '../../domain/ports/IPlatformRepository.js';
import { IMembershipAdminRepository } from '../../domain/ports/IMembershipAdminRepository.js';
import { IAuditRepository } from '../../domain/ports/IAuditRepository.js';

@injectable()
export class GetPlatformDashboardUseCase {
  constructor(
    @inject(TOKENS.PlatformRepository) private platformRepository: IPlatformRepository,
    @inject(TOKENS.MembershipAdminRepository) private membershipRepository: IMembershipAdminRepository,
    @inject(TOKENS.AuditRepository) private auditRepository: IAuditRepository,
  ) {}

  public async execute() {
    const [dashboard, totalDirectors, totalSpecialists, lastLogins] = await Promise.all([
      this.platformRepository.getDashboard(),
      this.membershipRepository.countActiveByRole('ADMIN'),
      this.membershipRepository.countActiveByRoles(['SPECIALIST', 'PSYCHOLOGIST']),
      this.auditRepository.getLastLoginsByRole(),
    ]);

    return {
      ...dashboard,
      total_directors: totalDirectors,
      total_specialists: totalSpecialists,
      last_logins: lastLogins,
    };
  }
}

@injectable()
export class ListInstitutionsUseCase {
  constructor(@inject(TOKENS.PlatformRepository) private platformRepository: IPlatformRepository) {}

  public execute() {
    return this.platformRepository.listInstitutions();
  }
}
