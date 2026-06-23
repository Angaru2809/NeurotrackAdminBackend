import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import {
  IMembershipAdminRepository,
  ListDirectorsFilters,
  UpdateDirectorInput,
  AssignDirectorInput,
} from '../../domain/ports/IMembershipAdminRepository.js';

@injectable()
export class ListDirectorsUseCase {
  constructor(@inject(TOKENS.MembershipAdminRepository) private membershipRepository: IMembershipAdminRepository) {}

  public execute(filters: ListDirectorsFilters) {
    return this.membershipRepository.listDirectors(filters);
  }
}

@injectable()
export class CreateDirectorUseCase {
  constructor(@inject(TOKENS.MembershipAdminRepository) private membershipRepository: IMembershipAdminRepository) {}

  public execute(input: AssignDirectorInput) {
    return this.membershipRepository.assignDirector(input);
  }
}

@injectable()
export class UpdateDirectorUseCase {
  constructor(@inject(TOKENS.MembershipAdminRepository) private membershipRepository: IMembershipAdminRepository) {}

  public execute(userId: string, input: UpdateDirectorInput, updatedBy: string) {
    return this.membershipRepository.updateDirector(userId, input, updatedBy);
  }
}

@injectable()
export class DeactivateDirectorUseCase {
  constructor(@inject(TOKENS.MembershipAdminRepository) private membershipRepository: IMembershipAdminRepository) {}

  public execute(userId: string, deactivatedBy: string) {
    return this.membershipRepository.deactivateDirector(userId, deactivatedBy);
  }
}

@injectable()
export class ResendDirectorInvitationUseCase {
  constructor(@inject(TOKENS.MembershipAdminRepository) private membershipRepository: IMembershipAdminRepository) {}

  public execute(userId: string, resentBy: string) {
    return this.membershipRepository.resendDirectorInvitation(userId, resentBy);
  }
}
