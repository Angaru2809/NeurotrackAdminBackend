import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import { IPlatformRepository } from '../../domain/ports/IPlatformRepository.js';

@injectable()
export class GetPlatformDashboardUseCase {
  constructor(@inject(TOKENS.PlatformRepository) private platformRepository: IPlatformRepository) {}

  public execute() {
    return this.platformRepository.getDashboard();
  }
}

@injectable()
export class ListInstitutionsUseCase {
  constructor(@inject(TOKENS.PlatformRepository) private platformRepository: IPlatformRepository) {}

  public execute() {
    return this.platformRepository.listInstitutions();
  }
}
