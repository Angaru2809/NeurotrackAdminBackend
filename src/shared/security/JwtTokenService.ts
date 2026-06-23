import jwt from 'jsonwebtoken';
import { singleton } from 'tsyringe';
import {
  ITokenService,
  IAccessTokenPayload,
  IRefreshTokenPayload,
} from './ITokenService.js';
import { isProduction, requireEnv } from '../config/env.js';

@singleton()
export class JwtTokenService implements ITokenService {
  private readonly jwtSecret = isProduction()
    ? requireEnv('JWT_SECRET')
    : (process.env.JWT_SECRET || 'dev-jwt-secret');

  private readonly jwtRefreshSecret = isProduction()
    ? requireEnv('JWT_REFRESH_SECRET')
    : (process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret');

  public generateAccessToken(payload: IAccessTokenPayload): string {
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: (process.env.JWT_ACCESS_EXPIRATION || '15m') as jwt.SignOptions['expiresIn'],
    });
  }

  public generateRefreshToken(payload: IRefreshTokenPayload): string {
    return jwt.sign(payload, this.jwtRefreshSecret, {
      expiresIn: (process.env.JWT_REFRESH_EXPIRATION || '7d') as jwt.SignOptions['expiresIn'],
    });
  }

  public verifyAccessToken(token: string): IAccessTokenPayload | null {
    try {
      return jwt.verify(token, this.jwtSecret) as IAccessTokenPayload;
    } catch {
      return null;
    }
  }

  public verifyRefreshToken(token: string): IRefreshTokenPayload | null {
    try {
      return jwt.verify(token, this.jwtRefreshSecret) as IRefreshTokenPayload;
    } catch {
      return null;
    }
  }
}
