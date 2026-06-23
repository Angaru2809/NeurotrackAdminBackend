import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import { IAuditRepository, ListAuditFilters } from '../../domain/ports/IAuditRepository.js';

@injectable()
export class ListAuditLogsUseCase {
  constructor(@inject(TOKENS.AuditRepository) private auditRepository: IAuditRepository) {}

  public execute(filters: ListAuditFilters) {
    return this.auditRepository.listAuditLogs(filters);
  }
}
