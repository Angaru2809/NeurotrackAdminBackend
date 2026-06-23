export const TOKENS = {
  UserRepository: Symbol.for('IUserRepository'),
  RefreshSessionRepository: Symbol.for('IRefreshSessionRepository'),
  PlatformRepository: Symbol.for('IPlatformRepository'),
  InstitutionAdminRepository: Symbol.for('IInstitutionAdminRepository'),
  MembershipAdminRepository: Symbol.for('IMembershipAdminRepository'),
  SubscriptionRepository: Symbol.for('ISubscriptionRepository'),
  AuditRepository: Symbol.for('IAuditRepository'),
  PasswordHasher: Symbol.for('IPasswordHasher'),
  TokenService: Symbol.for('ITokenService'),
};
