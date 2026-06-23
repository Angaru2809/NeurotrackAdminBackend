import 'reflect-metadata';
import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { createApiRouter } from './routes/index.js';
import { ErrorHandler } from './shared/middleware/ErrorHandler.js';
import { Logger } from './shared/logger/Logger.js';
import { parseCsvEnv, isProduction } from './shared/config/env.js';

export function createExpressApp(): Express {
  const app = express();

  app.use(helmet());

  const allowedOrigins = parseCsvEnv('CORS_ORIGINS');
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (!isProduction() && allowedOrigins.length === 0) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());

  app.use((req, _res, next) => {
    Logger.http(`${req.method} ${req.path}`);
    next();
  });

  const prefix = process.env.API_PREFIX || '/api/v1';
  app.use(prefix, createApiRouter());
  app.use(ErrorHandler);

  return app;
}
