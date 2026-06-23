import bcrypt from 'bcrypt';
import { singleton } from 'tsyringe';
import { IPasswordHasher } from './IPasswordHasher.js';

@singleton()
export class BcryptPasswordHasher implements IPasswordHasher {
  public async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, 10);
  }

  public async compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
