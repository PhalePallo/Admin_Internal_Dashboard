import { supabaseDesktop } from "../utils/dbDesktop.js";
import { School, SchoolStats } from "../types/school.js";

/**
 * Get all schools
 */
export const getAllSchools = async (): Promise<School[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("schools")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as School[]) || [];
  } catch (error) {
    console.error("Error fetching schools:", error);
    throw error;
  }
};

/**
 * Get school by ID
 */
export const getSchoolById = async (
  schoolId: string
): Promise<School | null> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("schools")
      .select("*")
      .eq("id", schoolId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return (data as School) || null;
  } catch (error) {
    console.error(`Error fetching school ${schoolId}:`, error);
    throw error;
  }
};

/**
 * Get school by code
 */
export const getSchoolByCode = async (code: string): Promise<School | null> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("schools")
      .select("*")
      .eq("code", code)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return (data as School) || null;
  } catch (error) {
    console.error(`Error fetching school with code ${code}:`, error);
    throw error;
  }
};

/**
 * Get schools by status
 */
export const getSchoolsByStatus = async (
  status: "trial" | "active" | "suspended"
): Promise<School[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("schools")
      .select("*")
      .eq("status", status)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as School[]) || [];
  } catch (error) {
    console.error(`Error fetching schools with status ${status}:`, error);
    throw error;
  }
};

/**
 * Get trial schools
 */
export const getTrialSchools = async (): Promise<School[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("schools")
      .select("*")
      .eq("status", "trial")
      .order("trial_ends_at", { ascending: true });

    if (error) throw error;
    return (data as School[]) || [];
  } catch (error) {
    console.error("Error fetching trial schools:", error);
    throw error;
  }
};

/**
 * Get school with statistics
 */
export const getSchoolWithStats = async (
  schoolId: string
): Promise<SchoolStats | null> => {
  try {
    const school = await getSchoolById(schoolId);
    if (!school) return null;

    // Get student count
    const { count: studentCount } = await supabaseDesktop
      .from("billing_learners")
      .select("*", { count: "exact", head: true })
      .eq("school_id", schoolId);

    // Get payment count
    const { count: paymentCount } = await supabaseDesktop
      .from("payments")
      .select("*", { count: "exact", head: true });

    // Get active debit orders count
    const { count: debitOrderCount } = await supabaseDesktop
      .from("debit_orders")
      .select("*", { count: "exact", head: true })
      .eq("status", "active");

    return {
      ...school,
      student_count: studentCount || 0,
      payment_count: paymentCount || 0,
      active_debit_orders: debitOrderCount || 0,
    };
  } catch (error) {
    console.error(`Error fetching school stats for ${schoolId}:`, error);
    throw error;
  }
};

/**
 * Get all schools with statistics
 */
export const getAllSchoolsWithStats = async (): Promise<SchoolStats[]> => {
  try {
    const schools = await getAllSchools();
    const schoolsWithStats = await Promise.all(
      schools.map(async (school) => {
        const stats = await getSchoolWithStats(school.id);
        return stats || school;
      })
    );
    return schoolsWithStats;
  } catch (error) {
    console.error("Error fetching schools with stats:", error);
    throw error;
  }
};
/**
 * Get school growth trend (current vs previous month)
 */
export const getSchoolGrowthTrend = async (): Promise<{
  currentCount: number;
  previousCount: number;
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

    // Get current month schools
    const { data: currentData, error: currentError } = await supabaseDesktop
      .from("schools")
      .select("*", { count: "exact", head: true })
      .gte("created_at", currentMonthStart.toISOString());

    if (currentError) throw currentError;

    // Get previous month schools
    const { data: previousData, error: previousError } = await supabaseDesktop
      .from("schools")
      .select("*", { count: "exact", head: true })
      .gte("created_at", previousMonthStart.toISOString())
      .lt("created_at", previousMonthEnd.toISOString());

    if (previousError) throw previousError;

    const currentCount = currentData?.length || 0;
    const previousCount = previousData?.length || 0;

    // Calculate percentage change
    const percentageChange =
      previousCount > 0
        ? ((currentCount - previousCount) / previousCount) * 100
        : currentCount > 0
        ? 100
        : 0;

    return {
      currentCount,
      previousCount,
      percentageChange: parseFloat(percentageChange.toFixed(1)),
    };
  } catch (error) {
    console.error("Error calculating school growth trend:", error);
    throw error;
  }
};
