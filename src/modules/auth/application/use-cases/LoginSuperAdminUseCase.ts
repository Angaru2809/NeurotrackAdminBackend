import { injectable, inject } from 'tsyringe';
import { TOKENS } from '../../../../shared/config/tokens.js';
import { IUserRepository } from '../../domain/ports/IUserRepository.js';
import { IRefreshSessionRepository } from '../../domain/ports/IRefreshSessionRepository.js';
import { IPasswordHasher } from '../../../../shared/security/IPasswordHasher.js';
import { ITokenService } from '../../../../shared/security/ITokenService.js';
import { Email } from '../../domain/Email.js';
import { UserRole } from '../../domain/User.js';
import { UserMapper } from '../mappers/UserMapper.js';
import { ValidationError, UnauthorizedError } from '../../../../shared/kernel/exceptions/AppError.js';
import { AuditAction } from '@prisma/client';
import { PrismaService } from '../../../../shared/database/prisma/PrismaService.js';

export interface LoginSuperAdminCommand {
  email: string;
  password: string;
  userAgent?: string;
  ipAddress?: string;
}

@injectable()
export class LoginSuperAdminUseCase {
  constructor(
    @inject(TOKENS.UserRepository) private userRepository: IUserRepository,
    @inject(TOKENS.RefreshSessionRepository) private refreshSessionRepository: IRefreshSessionRepository,
    @inject(TOKENS.PasswordHasher) private passwordHasher: IPasswordHasher,
    @inject(TOKENS.TokenService) private tokenService: ITokenService,
    @inject(PrismaService) private prisma: PrismaService,
  ) {}

  public async execute(command: LoginSuperAdminCommand) {
    const emailResult = Email.create(command.email);
    if (emailResult.isFailure) throw new ValidationError(String(emailResult.errorValue()));

    const user = await this.userRepository.findByEmail(emailResult.getValue());
    if (!user || !user.isActive || user.role !== UserRole.SUPER_ADMIN) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const valid = await this.passwordHasher.compare(command.password, user.password.value);
    if (!valid) throw new UnauthorizedError('Invalid credentials');

    const accessToken = this.tokenService.generateAccessToken({
      userId: user.id.toString(),
      email: user.email.value,
      role: UserRole.SUPER_ADMIN,
    });

    const refreshToken = this.tokenService.generateRefreshToken({ userId: user.id.toString() });
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.refreshSessionRepository.create({
      userId: user.id.toString(),
      refreshToken,
      expiresAt,
      userAgent: command.userAgent,
      ipAddress: command.ipAddress,
    });

    await this.prisma.client.auditLog.create({
      data: {
        userId: user.id.toString(),
        tableName: 'users',
        recordId: user.id.toString(),
        action: AuditAction.LOGIN,
        ipAddress: command.ipAddress,
        userAgent: command.userAgent,
      },
    });

    return {
      user: UserMapper.toSuperAdminDTO(user),
      accessToken,
      refreshToken,
    };
  }
}
