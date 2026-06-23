export interface PlatformDashboard {
  total_institutions: number;
  active_institutions: number;
  suspended_institutions: number;
  trial_institutions: number;
  total_students: number;
  total_teachers: number;
  total_parents: number;
  recent_audit_events: AuditEventSummary[];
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
