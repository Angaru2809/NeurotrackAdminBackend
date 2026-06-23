export interface SubscriptionPlanItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price_monthly: number;
  max_students: number;
  max_teachers: number;
  max_campuses: number;
  features: string[];
  status: string;
}

export interface InstitutionSubscriptionItem {
  id: string;
  institution_id: string;
  institution_name: string;
  institution_status: string;
  plan_id: string;
  plan_code: string;
  plan_name: string;
  price_monthly: number;
  status: string;
  billing_cycle: string;
  start_date: string;
  end_date: string | null;
  renewal_date: string | null;
  student_count: number;
  teacher_count: number;
  usage_students_pct: number;
  usage_teachers_pct: number;
  notes: string | null;
}

export interface SubscriptionSummary {
  total_plans: number;
  active_subscriptions: number;
  trial_subscriptions: number;
  past_due_subscriptions: number;
  cancelled_subscriptions: number;
  estimated_mrr: number;
}

export interface UpsertSubscriptionInput {
  institutionId: string;
  planId: string;
  status?: string;
  billingCycle?: string;
  startDate: string;
  endDate?: string;
  renewalDate?: string;
  notes?: string;
  createdBy?: string;
}

export interface ISubscriptionRepository {
  getSummary(): Promise<SubscriptionSummary>;
  listPlans(): Promise<SubscriptionPlanItem[]>;
  listInstitutionSubscriptions(): Promise<InstitutionSubscriptionItem[]>;
  upsertSubscription(input: UpsertSubscriptionInput): Promise<InstitutionSubscriptionItem>;
  updateSubscriptionStatus(
    id: string,
    status: string,
    updatedBy: string,
    renewalDate?: string,
  ): Promise<InstitutionSubscriptionItem>;
}
