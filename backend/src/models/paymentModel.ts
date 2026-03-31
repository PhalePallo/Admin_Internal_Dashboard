import { supabaseDesktop } from "../utils/dbDesktop.js";
import {
  Payment,
  PaymentActivity,
  PaymentWithActivities,
} from "../types/payment.js";

/**
 * Get all payments
 */
export const getAllPayments = async (): Promise<Payment[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as Payment[]) || [];
  } catch (error) {
    console.error("Error fetching payments:", error);
    throw error;
  }
};

/**
 * Get all payment activities
 */
export const getAllPaymentActivities = async (): Promise<PaymentActivity[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("payment_activities")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as PaymentActivity[]) || [];
  } catch (error) {
    console.error("Error fetching payment activities:", error);
    throw error;
  }
};

/**
 * Get payment by ID
 */
export const getPaymentById = async (
  paymentId: number
): Promise<Payment | null> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("payments")
      .select("*")
      .eq("id", paymentId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return (data as Payment) || null;
  } catch (error) {
    console.error(`Error fetching payment ${paymentId}:`, error);
    throw error;
  }
};

/**
 * Get payments by parent ID
 */
export const getPaymentsByParentId = async (
  parentId: number
): Promise<Payment[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("payments")
      .select("*")
      .eq("parent_id", parentId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as Payment[]) || [];
  } catch (error) {
    console.error(`Error fetching payments for parent ${parentId}:`, error);
    throw error;
  }
};

/**
 * Get payments by status
 */
export const getPaymentsByStatus = async (
  status: "up_to_date" | "pending" | "overdue"
): Promise<Payment[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("payments")
      .select("*")
      .eq("status", status)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as Payment[]) || [];
  } catch (error) {
    console.error(`Error fetching payments with status ${status}:`, error);
    throw error;
  }
};

/**
 * Get payments by plan type
 */
export const getPaymentsByPlanType = async (
  planType: string
): Promise<Payment[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("payments")
      .select("*")
      .eq("plan_type", planType)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as Payment[]) || [];
  } catch (error) {
    console.error(`Error fetching payments with plan type ${planType}:`, error);
    throw error;
  }
};

/**
 * Get overdue payments
 */
export const getOverduePayments = async (): Promise<Payment[]> => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const { data, error } = await supabaseDesktop
      .from("payments")
      .select("*")
      .eq("status", "overdue")
      .lt("next_due_date", today)
      .order("next_due_date", { ascending: true });

    if (error) throw error;
    return (data as Payment[]) || [];
  } catch (error) {
    console.error("Error fetching overdue payments:", error);
    throw error;
  }
};

/**
 * Get payment activities for a payment
 */
export const getPaymentActivities = async (
  paymentId: number
): Promise<PaymentActivity[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("payment_activities")
      .select("*")
      .eq("payment_id", paymentId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as PaymentActivity[]) || [];
  } catch (error) {
    console.error(`Error fetching activities for payment ${paymentId}:`, error);
    throw error;
  }
};

/**
 * Get payment with activities
 */
export const getPaymentWithActivities = async (
  paymentId: number
): Promise<PaymentWithActivities | null> => {
  try {
    const payment = await getPaymentById(paymentId);
    if (!payment) return null;

    const activities = await getPaymentActivities(paymentId);
    return {
      ...payment,
      activities,
    };
  } catch (error) {
    console.error(
      `Error fetching payment with activities for ${paymentId}:`,
      error
    );
    throw error;
  }
};

/**
 * Get payment statistics
 */
export const getPaymentStatistics = async (): Promise<{
  total_payments: number;
  total_amount_due: number;
  total_amount_paid: number;
  pending_count: number;
  overdue_count: number;
  up_to_date_count: number;
}> => {
  try {
    const { data, error } = await supabaseDesktop.from("payments").select("*");

    if (error) throw error;

    const payments = (data as Payment[]) || [];
    return {
      total_payments: payments.length,
      total_amount_due: payments.reduce(
        (sum, p) => sum + (p.amount_due || 0),
        0
      ),
      total_amount_paid: payments.reduce(
        (sum, p) => sum + (p.amount_paid || 0),
        0
      ),
      pending_count: payments.filter((p) => p.status === "pending").length,
      overdue_count: payments.filter((p) => p.status === "overdue").length,
      up_to_date_count: payments.filter((p) => p.status === "up_to_date")
        .length,
    };
  } catch (error) {
    console.error("Error fetching payment statistics:", error);
    throw error;
  }
};
/**
 * Get payment growth trend (current vs previous month)
 */
export const getPaymentGrowthTrend = async (): Promise<{
  currentTotal: number;
  previousTotal: number;
  percentageChange: number;
}> => {
  try {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1
    );
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get current month payments total
    const { data: currentData, error: currentError } = await supabaseDesktop
      .from("payments")
      .select("amount_paid")
      .gte("created_at", currentMonthStart.toISOString());

    if (currentError) throw currentError;

    // Get previous month payments total
    const { data: previousData, error: previousError } = await supabaseDesktop
      .from("payments")
      .select("amount_paid")
      .gte("created_at", previousMonthStart.toISOString())
      .lt("created_at", previousMonthEnd.toISOString());

    if (previousError) throw previousError;

    const currentTotal =
      (currentData || []).reduce(
        (sum: number, p: any) => sum + (p.amount_paid || 0),
        0
      ) || 0;
    const previousTotal =
      (previousData || []).reduce(
        (sum: number, p: any) => sum + (p.amount_paid || 0),
        0
      ) || 0;

    // Calculate percentage change
    const percentageChange =
      previousTotal > 0
        ? ((currentTotal - previousTotal) / previousTotal) * 100
        : currentTotal > 0
        ? 100
        : 0;

    return {
      currentTotal,
      previousTotal,
      percentageChange: parseFloat(percentageChange.toFixed(1)),
    };
  } catch (error) {
    console.error("Error calculating payment growth trend:", error);
    throw error;
  }
};
