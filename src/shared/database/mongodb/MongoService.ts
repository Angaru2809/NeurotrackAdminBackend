import mongoose from 'mongoose';
import { singleton } from 'tsyringe';

@singleton()
export class MongoService {
  public async connect(): Promise<void> {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/neurotrack_kids';
    await mongoose.connect(uri);
  }

  public async disconnect(): Promise<void> {
    await mongoose.disconnect();
  }
}
