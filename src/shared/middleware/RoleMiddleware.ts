import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './AuthMiddleware.js';
import { ForbiddenError, UnauthorizedError } from '../kernel/exceptions/AppError.js';

export const RoleMiddleware = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new UnauthorizedError('Not authenticated'));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions'));
    }
    next();
  };
};
