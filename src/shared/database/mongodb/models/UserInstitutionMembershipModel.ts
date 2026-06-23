import mongoose, { Schema, Document } from 'mongoose';

export type MembershipStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'REJECTED';

export interface IUserInstitutionMembershipDocument extends Document {
  id: string;
  userId: string;
  institutionId: string;
  role: string;
  status: MembershipStatus;
}

const UserInstitutionMembershipSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    institutionId: { type: String, required: true, index: true },
    role: { type: String, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'ACTIVE', 'INACTIVE', 'REJECTED'],
      default: 'ACTIVE',
    },
    delegations: { type: [String], default: [] },
  },
  { timestamps: true, collection: 'user_institution_memberships' },
);

UserInstitutionMembershipSchema.index({ userId: 1, institutionId: 1, role: 1 }, { unique: true });

export const UserInstitutionMembershipModel =
  mongoose.models.UserInstitutionMembership ||
  mongoose.model<IUserInstitutionMembershipDocument>(
    'UserInstitutionMembership',
    UserInstitutionMembershipSchema,
  );
