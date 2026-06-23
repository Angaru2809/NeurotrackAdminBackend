export interface LastLoginSummary {
  user_id: string;
  user_name: string;
  user_role: string;
  institution_id: string | null;
  institution_name: string | null;
  logged_at: string;
}

export interface LastLoginsByRole {
  director: LastLoginSummary | null;
  teacher: LastLoginSummary | null;
  specialist: LastLoginSummary | null;
}

export interface AuditLogDetail {
  id: string;
  institution_id: string | null;
  institution_name: string | null;
  user_id: string | null;
  user_name: string | null;
  user_role: string | null;
  table_name: string;
  action: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface ListAuditFilters {
  page?: number;
  limit?: number;
  action?: string;
  institutionId?: string;
  search?: string;
}

export interface PaginatedAuditLogs {
  items: AuditLogDetail[];
  total: number;
  page: number;
  limit: number;
}

export interface IAuditRepository {
  listAuditLogs(filters: ListAuditFilters): Promise<PaginatedAuditLogs>;
  getLastLoginsByRole(): Promise<LastLoginsByRole>;
}
