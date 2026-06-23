import { Request, Response, NextFunction } from 'express';
import { AppError } from '../kernel/exceptions/AppError.js';
import { Logger } from '../logger/Logger.js';

export const ErrorHandler = (
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      error: error.constructor.name,
      message: error.message,
      details: error.details,
    });
    return;
  }

  Logger.error(`${req.method} ${req.path}: ${error.stack ?? error.message}`);
  res.status(500).json({
    success: false,
    error: 'UnexpectedError',
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
  });
};
