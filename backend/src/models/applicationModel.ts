import { supabaseDesktop } from "../utils/dbDesktop.js";
import { supabaseAdmin } from "../utils/db.js";

/**
 * Get application statistics
 * - Total Users from db.ts (main database)
 * - Payments & Schools from dbDesktop.ts
 */
export const getApplicationStats = async () => {
  try {
    // Get total users from main database (db.ts)
    const {
      data: users,
      count: usersCount,
      error: usersError,
    } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true });

    if (usersError) throw usersError;

    // Get total payments from desktop database
    const {
      data: payments,
      count: paymentsCount,
      error: paymentsError,
    } = await supabaseDesktop
      .from("payments")
      .select("id", { count: "exact", head: true });

    if (paymentsError) throw paymentsError;

    // Get total schools from desktop database
    const {
      data: schools,
      count: schoolsCount,
      error: schoolsError,
    } = await supabaseDesktop
      .from("schools")
      .select("id", { count: "exact", head: true });

    if (schoolsError) throw schoolsError;

    return {
      total_applications: usersCount || 0,
      submitted_count: schoolsCount || 0,
      completed_count: paymentsCount || 0,
      total_students: usersCount || 0,
    };
  } catch (error) {
    console.error("Error fetching application stats:", error);
    throw error;
  }
};
