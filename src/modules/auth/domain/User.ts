import { AggregateRoot } from '../../../shared/kernel/AggregateRoot.js';
import { UniqueEntityID } from '../../../shared/kernel/UniqueEntityID.js';
import { Result } from '../../../shared/kernel/Result.js';
import { Guard } from '../../../shared/kernel/Guard.js';
import { Email } from './Email.js';
import { Password } from './Password.js';

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  PARENT = 'PARENT',
  PSYCHOLOGIST = 'PSYCHOLOGIST',
  SPECIALIST = 'SPECIALIST',
}

interface UserProps {
  email: Email;
  password: Password;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export class User extends AggregateRoot<UserProps> {
  get email(): Email {
    return this.props.email;
  }

  get password(): Password {
    return this.props.password;
  }

  get firstName(): string {
    return this.props.firstName;
  }

  get lastName(): string {
    return this.props.lastName;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get createdAt(): Date {
    return this.props.createdAt ?? new Date();
  }

  private constructor(props: UserProps, id?: UniqueEntityID) {
    super(props, id);
  }

  public static create(props: UserProps, id?: UniqueEntityID): Result<User> {
    const guards = [
      Guard.againstNullOrUndefined(props.firstName, 'firstName'),
      Guard.againstNullOrUndefined(props.lastName, 'lastName'),
      Guard.isOneOf(props.role, Object.values(UserRole), 'role'),
    ];
    const guardResult = Guard.combine(guards);
    if (guardResult.isFailure) return Result.fail(String(guardResult.errorValue()));

    return Result.ok(
      new User(
        {
          ...props,
          isActive: props.isActive ?? true,
          createdAt: props.createdAt ?? new Date(),
          updatedAt: props.updatedAt ?? new Date(),
        },
        id,
      ),
    );
  }
}
