import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { z } from 'zod';
import { LoginSuperAdminUseCase } from '../../application/use-cases/LoginSuperAdminUseCase.js';
import { RefreshSuperAdminTokenUseCase } from '../../application/use-cases/RefreshSuperAdminTokenUseCase.js';
import { ValidationError } from '../../../../shared/kernel/exceptions/AppError.js';

@injectable()
export class AuthController {
  constructor(
    @inject(LoginSuperAdminUseCase) private loginUseCase: LoginSuperAdminUseCase,
    @inject(RefreshSuperAdminTokenUseCase) private refreshUseCase: RefreshSuperAdminTokenUseCase,
  ) {}

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      });
      const validation = schema.safeParse(req.body);
      if (!validation.success) throw new ValidationError('Validation error', validation.error.format());

      const result = await this.loginUseCase.execute({
        email: validation.data.email,
        password: validation.data.password,
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(200).json({
        success: true,
        message: 'Logged in successfully',
        data: { user: result.user, access_token: result.accessToken },
      });
    } catch (error) {
      next(error);
    }
  };

  public refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body.refresh_token;
      if (!refreshToken) throw new ValidationError('Refresh token is required');

      const result = await this.refreshUseCase.execute(
        refreshToken,
        req.headers['user-agent'],
        req.ip,
      );

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(200).json({
        success: true,
        data: { access_token: result.accessToken },
      });
    } catch (error) {
      next(error);
    }
  };
}
