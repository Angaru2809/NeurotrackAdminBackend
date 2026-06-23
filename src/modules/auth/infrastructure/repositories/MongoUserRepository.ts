import { singleton } from 'tsyringe';
import { IUserRepository } from '../../domain/ports/IUserRepository.js';
import { User } from '../../domain/User.js';
import { Email } from '../../domain/Email.js';
import { UserModel } from '../../../../shared/database/mongodb/models/UserModel.js';
import { UserMapper } from '../../application/mappers/UserMapper.js';

@singleton()
export class MongoUserRepository implements IUserRepository {
  public async findByEmail(email: Email): Promise<User | null> {
    const doc = await UserModel.findOne({ email: email.value }).lean();
    if (!doc) return null;
    return UserMapper.toDomain(doc as unknown as Record<string, unknown>);
  }

  public async findById(id: string): Promise<User | null> {
    const doc = await UserModel.findOne({ id }).lean();
    if (!doc) return null;
    return UserMapper.toDomain(doc as unknown as Record<string, unknown>);
  }
}
