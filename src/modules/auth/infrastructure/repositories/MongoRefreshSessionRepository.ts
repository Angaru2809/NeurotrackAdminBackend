import { singleton } from 'tsyringe';
import {
  IRefreshSessionRepository,
  RefreshSession,
  CreateRefreshSession,
} from '../../domain/ports/IRefreshSessionRepository.js';
import { SessionModel, ISessionDocument } from '../../../../shared/database/mongodb/models/SessionModel.js';

@singleton()
export class MongoRefreshSessionRepository implements IRefreshSessionRepository {
  public async findActiveByRefreshToken(refreshToken: string): Promise<RefreshSession | null> {
    const session = await SessionModel.findOne({ refreshToken, isRevoked: false }).lean<ISessionDocument>();
    if (!session) return null;
    return {
      userId: session.userId,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
      isRevoked: session.isRevoked,
    };
  }

  public async revokeByRefreshToken(refreshToken: string): Promise<void> {
    await SessionModel.updateOne({ refreshToken, isRevoked: false }, { $set: { isRevoked: true } });
  }

  public async create(session: CreateRefreshSession): Promise<void> {
    await SessionModel.create(session);
  }
}
