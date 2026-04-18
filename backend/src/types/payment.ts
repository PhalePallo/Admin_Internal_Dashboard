export interface Payment {
  id: number;
  parent_id: number | null;
  parent_name: string;
  student_name: string;
  plan_type:
    | "pay_monthly"
    | "pay_per_term"
    | "pay_once_per_year"
    | "buy_now_pay_later"
    | "forward_funding"
    | "sibling_benefit";
  status: "up_to_date" | "pending" | "overdue";
  next_due_date: string | null;
  amount_due: number;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
  last_sync_at: string | null;
  last_payment_date: string | null;
  netcash_reference: string | null;
  amount_paid: number;
  transaction_id: string | null;
}

export interface PaymentActivity {
  id: number;
  payment_id: number;
  activity_type: string;
  details: Record<string, any>;
  created_at: string;
}

export interface PaymentWithActivities extends Payment {
  activities?: PaymentActivity[];
}
