export interface AssignDirectorInput {
  institutionId: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  phone?: string;
  assignedBy: string;
}

export interface DirectorAssignmentResult {
  user_id: string;
  membership_id: string;
  institution_id: string;
  email: string;
  first_name: string;
  last_name: string;
}

export interface IMembershipAdminRepository {
  countActiveByRole(role: string): Promise<number>;
  assignDirector(input: AssignDirectorInput): Promise<DirectorAssignmentResult>;
}
