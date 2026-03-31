export interface School {
  id: string;
  name: string;
  code: string;
  trial_days: number;
  trial_starts_at: string | null;
  trial_ends_at: string | null;
  status: "trial" | "active" | "suspended";
  created_at: string;
  updated_at: string;
  auth_user_id: string | null;
  admin_name?: string | null;
  admin_email?: string | null;
}

export interface SchoolStats extends School {
  student_count?: number;
  payment_count?: number;
  active_debit_orders?: number;
}
