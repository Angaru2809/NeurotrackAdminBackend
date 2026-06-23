import 'reflect-metadata';
import { container } from 'tsyringe';
import { TOKENS } from './tokens.js';
import { MongoUserRepository } from '../../modules/auth/infrastructure/repositories/MongoUserRepository.js';
import { MongoRefreshSessionRepository } from '../../modules/auth/infrastructure/repositories/MongoRefreshSessionRepository.js';
import { PrismaPlatformRepository, PrismaInstitutionAdminRepository } from '../../modules/platform/infrastructure/repositories/PrismaPlatformRepository.js';
import { MongoMembershipAdminRepository } from '../../modules/platform/infrastructure/repositories/MongoMembershipAdminRepository.js';
import { PrismaAuditRepository } from '../../modules/platform/infrastructure/repositories/PrismaAuditRepository.js';
import { PrismaSubscriptionRepository } from '../../modules/subscription/infrastructure/repositories/PrismaSubscriptionRepository.js';
import { BcryptPasswordHasher } from '../security/BcryptPasswordHasher.js';
import { JwtTokenService } from '../security/JwtTokenService.js';

export { TOKENS };

export function bootstrapContainer(): void {
  container.registerSingleton(TOKENS.UserRepository, MongoUserRepository);
  container.registerSingleton(TOKENS.RefreshSessionRepository, MongoRefreshSessionRepository);
  container.registerSingleton(TOKENS.PlatformRepository, PrismaPlatformRepository);
  container.registerSingleton(TOKENS.InstitutionAdminRepository, PrismaInstitutionAdminRepository);
  container.registerSingleton(TOKENS.MembershipAdminRepository, MongoMembershipAdminRepository);
  container.registerSingleton(TOKENS.AuditRepository, PrismaAuditRepository);
  container.registerSingleton(TOKENS.SubscriptionRepository, PrismaSubscriptionRepository);
  container.registerSingleton(TOKENS.PasswordHasher, BcryptPasswordHasher);
  container.registerSingleton(TOKENS.TokenService, JwtTokenService);
}
