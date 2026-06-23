import { ValueObject } from '../../../shared/kernel/ValueObject.js';
import { Result } from '../../../shared/kernel/Result.js';
import { Guard } from '../../../shared/kernel/Guard.js';

interface EmailProps {
  value: string;
}

export class Email extends ValueObject<EmailProps> {
  get value(): string {
    return this.props.value;
  }

  private constructor(props: EmailProps) {
    super(props);
  }

  public static create(email: string): Result<Email> {
    const guard = Guard.againstNullOrUndefined(email, 'email');
    if (guard.isFailure) return Result.fail(guard.errorValue());

    const formatted = email.trim().toLowerCase();
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(formatted)) return Result.fail('Invalid email format');

    return Result.ok(new Email({ value: formatted }));
  }
}
