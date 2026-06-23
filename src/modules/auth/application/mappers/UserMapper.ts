import { User, UserRole } from '../../domain/User.js';
import { Email } from '../../domain/Email.js';
import { Password } from '../../domain/Password.js';
import { UniqueEntityID } from '../../../../shared/kernel/UniqueEntityID.js';

export interface ISuperAdminDTO {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
}

export class UserMapper {
  public static toSuperAdminDTO(user: User): ISuperAdminDTO {
    return {
      id: user.id.toString(),
      email: user.email.value,
      first_name: user.firstName,
      last_name: user.lastName,
      role: user.role,
      is_active: user.isActive,
    };
  }

  public static toDomain(raw: Record<string, unknown>): User | null {
    const emailResult = Email.create(String(raw.email));
    const passwordResult = Password.create(String(raw.passwordHash), true);
    if (emailResult.isFailure || passwordResult.isFailure) return null;

    const userResult = User.create(
      {
        email: emailResult.getValue(),
        password: passwordResult.getValue(),
        firstName: String(raw.firstName),
        lastName: String(raw.lastName),
        role: raw.role as UserRole,
        isActive: Boolean(raw.isActive),
        phone: raw.phone ? String(raw.phone) : undefined,
        createdAt: raw.createdAt as Date,
        updatedAt: raw.updatedAt as Date,
      },
      new UniqueEntityID(String(raw.id)),
    );

    return userResult.isSuccess ? userResult.getValue() : null;
  }
}
