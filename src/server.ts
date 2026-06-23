import 'reflect-metadata';
import 'dotenv/config';
import { createServer } from 'http';
import { createExpressApp } from './app.js';
import { bootstrapContainer } from './shared/config/container.js';
import { PrismaService } from './shared/database/prisma/PrismaService.js';
import { MongoService } from './shared/database/mongodb/MongoService.js';
import { Logger } from './shared/logger/Logger.js';
import { container } from 'tsyringe';

async function bootstrap() {
  Logger.info('Starting NeuroTrack Admin Backend...');

  try {
    bootstrapContainer();

    const prismaService = container.resolve(PrismaService);
    await prismaService.connect();
    Logger.info('PostgreSQL connected');

    const mongoService = container.resolve(MongoService);
    await mongoService.connect();
    Logger.info('MongoDB connected');

    const app = createExpressApp();
    const httpServer = createServer(app);
    const port = process.env.PORT || 4001;

    httpServer.listen(port, () => {
      Logger.info(`NeuroTrack Admin API on http://localhost:${port}/api/v1`);
    });

    const shutdown = async () => {
      await prismaService.disconnect();
      await mongoService.disconnect();
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.stack ?? error.message : String(error);
    Logger.error(`Bootstrap failed: ${message}`);
    process.exit(1);
  }
}

bootstrap();
