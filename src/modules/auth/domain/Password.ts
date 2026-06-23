import { ValueObject } from '../../../shared/kernel/ValueObject.js';
import { Result } from '../../../shared/kernel/Result.js';
import { Guard } from '../../../shared/kernel/Guard.js';

interface PasswordProps {
  value: string;
  isHashed: boolean;
}

export class Password extends ValueObject<PasswordProps> {
  get value(): string {
    return this.props.value;
  }

  get isHashed(): boolean {
    return this.props.isHashed;
  }

  private constructor(props: PasswordProps) {
    super(props);
  }

  public static create(password: string, isAlreadyHashed = false): Result<Password> {
    const guard = Guard.againstNullOrUndefined(password, 'password');
    if (guard.isFailure) return Result.fail(guard.errorValue());
    if (!isAlreadyHashed) {
      const lengthGuard = Guard.againstAtLeast(6, password, 'password');
      if (lengthGuard.isFailure) return Result.fail(lengthGuard.errorValue());
    }
    return Result.ok(new Password({ value: password, isHashed: isAlreadyHashed }));
  }
}
