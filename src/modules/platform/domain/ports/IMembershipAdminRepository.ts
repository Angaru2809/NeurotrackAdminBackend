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

export interface DirectorSummary {
  user_id: string;
  membership_id: string;
  institution_id: string;
  institution_name: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  membership_status: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface ListDirectorsFilters {
  institutionId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedDirectors {
  items: DirectorSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface UpdateDirectorInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface IMembershipAdminRepository {
  countActiveByRole(role: string): Promise<number>;
  countActiveByRoles(roles: string[]): Promise<number>;
  assignDirector(input: AssignDirectorInput): Promise<DirectorAssignmentResult>;
  listDirectors(filters: ListDirectorsFilters): Promise<PaginatedDirectors>;
  updateDirector(userId: string, input: UpdateDirectorInput, updatedBy: string): Promise<DirectorSummary>;
  deactivateDirector(userId: string, deactivatedBy: string): Promise<void>;
  resendDirectorInvitation(userId: string, resentBy: string): Promise<{ message: string }>;
}
