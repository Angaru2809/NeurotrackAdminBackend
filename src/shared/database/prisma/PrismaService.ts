import { PrismaClient } from '@prisma/client';
import { singleton } from 'tsyringe';

@singleton()
export class PrismaService {
  private _client = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

  public get client(): PrismaClient {
    return this._client;
  }

  public async connect(): Promise<void> {
    await this._client.$connect();
  }

  public async disconnect(): Promise<void> {
    await this._client.$disconnect();
  }
}
