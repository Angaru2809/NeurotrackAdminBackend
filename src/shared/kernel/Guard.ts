import { Result } from './Result.js';

export class Guard {
  public static combine(guardResults: Result<unknown>[]): Result<string> {
    for (const result of guardResults) {
      if (result.isFailure) return result as Result<string>;
    }
    return Result.ok<string>();
  }

  public static againstNullOrUndefined(argument: unknown, argumentName: string): Result<string> {
    if (argument === null || argument === undefined || argument === '') {
      return Result.fail<string>(`${argumentName} is required`);
    }
    return Result.ok<string>();
  }

  public static isOneOf(value: unknown, validValues: unknown[], argumentName: string): Result<string> {
    if (validValues.includes(value)) return Result.ok<string>();
    return Result.fail<string>(`${argumentName} is invalid`);
  }

  public static againstAtLeast(numChars: number, text: string, argumentName: string): Result<string> {
    if (text.length < numChars) {
      return Result.fail<string>(`${argumentName} must be at least ${numChars} characters`);
    }
    return Result.ok<string>();
  }
}
