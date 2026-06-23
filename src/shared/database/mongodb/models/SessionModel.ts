import mongoose, { Schema, Document } from 'mongoose';

export interface ISessionDocument extends Document {
  userId: string;
  refreshToken: string;
  expiresAt: Date;
  isRevoked: boolean;
  userAgent?: string;
  ipAddress?: string;
}

const SessionSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    refreshToken: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    isRevoked: { type: Boolean, default: false },
    userAgent: { type: String },
    ipAddress: { type: String },
  },
  { timestamps: true, collection: 'sessions' },
);

SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SessionModel =
  mongoose.models.Session || mongoose.model<ISessionDocument>('Session', SessionSchema);
