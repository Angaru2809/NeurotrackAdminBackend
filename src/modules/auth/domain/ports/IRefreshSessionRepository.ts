export interface RefreshSession {
  userId: string;
  refreshToken: string;
  expiresAt: Date;
  isRevoked: boolean;
}

export interface CreateRefreshSession {
  userId: string;
  refreshToken: string;
  expiresAt: Date;
  userAgent?: string;
  ipAddress?: string;
}

export interface IRefreshSessionRepository {
  findActiveByRefreshToken(refreshToken: string): Promise<RefreshSession | null>;
  revokeByRefreshToken(refreshToken: string): Promise<void>;
  create(session: CreateRefreshSession): Promise<void>;
}
