import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import { IUserRepository } from '../../domain/ports/IUserRepository.js';
import { IRefreshSessionRepository } from '../../domain/ports/IRefreshSessionRepository.js';
import { ITokenService } from '../../../../shared/security/ITokenService.js';
import { UserRole } from '../../domain/User.js';
import { UnauthorizedError } from '../../../../shared/kernel/exceptions/AppError.js';

@injectable()
export class RefreshSuperAdminTokenUseCase {
  constructor(
    @inject(TOKENS.UserRepository) private userRepository: IUserRepository,
    @inject(TOKENS.RefreshSessionRepository) private refreshSessionRepository: IRefreshSessionRepository,
    @inject(TOKENS.TokenService) private tokenService: ITokenService,
  ) {}

  public async execute(refreshToken: string, userAgent?: string, ipAddress?: string) {
    const payload = this.tokenService.verifyRefreshToken(refreshToken);
    if (!payload) throw new UnauthorizedError('Invalid refresh token');

    const session = await this.refreshSessionRepository.findActiveByRefreshToken(refreshToken);
    if (!session || new Date() > session.expiresAt) {
      throw new UnauthorizedError('Session expired');
    }

    const user = await this.userRepository.findById(payload.userId);
    if (!user || !user.isActive || user.role !== UserRole.SUPER_ADMIN) {
      throw new UnauthorizedError('User inactive');
    }

    await this.refreshSessionRepository.revokeByRefreshToken(refreshToken);

    const newAccessToken = this.tokenService.generateAccessToken({
      userId: user.id.toString(),
      email: user.email.value,
      role: UserRole.SUPER_ADMIN,
    });
    const newRefreshToken = this.tokenService.generateRefreshToken({ userId: user.id.toString() });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.refreshSessionRepository.create({
      userId: user.id.toString(),
      refreshToken: newRefreshToken,
      expiresAt,
      userAgent,
      ipAddress,
    });

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }
}
