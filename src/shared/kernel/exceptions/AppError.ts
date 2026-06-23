export abstract class AppError extends Error {
  public abstract readonly statusCode: number;

  constructor(message: string, public readonly details: unknown = null) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  public readonly statusCode = 400;
}

export class UnauthorizedError extends AppError {
  public readonly statusCode = 401;
}

export class ForbiddenError extends AppError {
  public readonly statusCode = 403;
}

export class NotFoundError extends AppError {
  public readonly statusCode = 404;
}

export class ConflictError extends AppError {
  public readonly statusCode = 409;
}
