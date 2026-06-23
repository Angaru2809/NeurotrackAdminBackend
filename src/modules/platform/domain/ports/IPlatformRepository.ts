export interface PlatformDashboard {
  total_institutions: number;
  active_institutions: number;
  suspended_institutions: number;
  trial_institutions: number;
  total_students: number;
  total_teachers: number;
  total_parents: number;
  total_directors: number;
  total_specialists: number;
  recent_audit_events: AuditEventSummary[];
  last_logins: {
    director: LastLoginSummary | null;
    teacher: LastLoginSummary | null;
    specialist: LastLoginSummary | null;
  };
}

export interface LastLoginSummary {
  user_id: string;
  user_name: string;
  user_role: string;
  institution_id: string | null;
  institution_name: string | null;
  logged_at: string;
}

export interface AuditEventSummary {
  id: string;
  institution_id: string | null;
  user_id: string | null;
  table_name: string;
  action: string;
  created_at: string;
}

export interface InstitutionSummary {
  id: string;
  name: string;
  nit: string | null;
  email: string | null;
  phone: string | null;
  logo_url: string | null;
  status: string;
  student_count: number;
  teacher_count: number;
  created_at: string;
}

export interface CreateInstitutionInput {
  name: string;
  nit?: string;
  email?: string;
  phone?: string;
  logoUrl?: string;
  status?: string;
  createdBy?: string;
}

export interface IPlatformRepository {
  getDashboard(): Promise<PlatformDashboard>;
  listInstitutions(): Promise<InstitutionSummary[]>;
}

export interface IInstitutionAdminRepository {
  create(input: CreateInstitutionInput): Promise<InstitutionSummary>;
  updateStatus(id: string, status: string, updatedBy?: string): Promise<InstitutionSummary>;
  findById(id: string): Promise<InstitutionSummary | null>;
}
