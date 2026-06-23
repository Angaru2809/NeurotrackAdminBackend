export interface IAccessTokenPayload {
  userId: string;
  email: string;
  role: string;
  institutionId?: string;
  membershipId?: string;
  membershipStatus?: 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'REJECTED';
}

export interface IRefreshTokenPayload {
  userId: string;
}

export interface ITokenService {
  generateAccessToken(payload: IAccessTokenPayload): string;
  generateRefreshToken(payload: IRefreshTokenPayload): string;
  verifyAccessToken(token: string): IAccessTokenPayload | null;
  verifyRefreshToken(token: string): IRefreshTokenPayload | null;
}
