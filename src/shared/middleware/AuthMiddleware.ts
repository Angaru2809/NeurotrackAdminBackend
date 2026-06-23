import { Request, Response, NextFunction } from 'express';
import { container } from 'tsyringe';
import { JwtTokenService } from '../security/JwtTokenService.js';
import { UnauthorizedError } from '../kernel/exceptions/AppError.js';
import { IAccessTokenPayload } from '../security/ITokenService.js';

export interface AuthenticatedRequest extends Request {
  user?: IAccessTokenPayload;
}

export const AuthMiddleware = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or malformed Authorization header'));
  }

  const token = authHeader.split(' ')[1];
  const payload = container.resolve(JwtTokenService).verifyAccessToken(token);
  if (!payload) {
    return next(new UnauthorizedError('Invalid or expired access token'));
  }

  req.user = payload;
  next();
};
