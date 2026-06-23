/**
 * Crea usuario SUPER_ADMIN en MongoDB (misma colección users que backendNeuro).
 * Uso: npm run seed:super-admin
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

const SUPER_ADMIN_ID = 'f1000000-0000-4000-8000-000000000001';
const EMAIL = 'admin@neurotrack.com';
const PASSWORD = 'Admin1234';

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    role: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { collection: 'users', timestamps: true },
);

const User = mongoose.models.SeedUser || mongoose.model('SeedUser', UserSchema);

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is required');

  await mongoose.connect(uri);
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  await User.findOneAndUpdate(
    { email: EMAIL },
    {
      $set: {
        id: SUPER_ADMIN_ID,
        email: EMAIL,
        passwordHash,
        firstName: 'NeuroTrack',
        lastName: 'Super Admin',
        role: 'SUPER_ADMIN',
        isActive: true,
      },
    },
    { upsert: true, new: true },
  );

  console.log('SUPER_ADMIN seeded:');
  console.log(`  email: ${EMAIL}`);
  console.log(`  password: ${PASSWORD}`);
  console.log(`  id: ${SUPER_ADMIN_ID}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
