import { User } from '../User.js';
import { Email } from '../Email.js';

export interface IUserRepository {
  findByEmail(email: Email): Promise<User | null>;
  findById(id: string): Promise<User | null>;
}
