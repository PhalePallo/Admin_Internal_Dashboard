// backend/src/models/userModel.ts
import { supabaseAdmin } from "../utils/db.js";
import { User, CreateUserData, UpdateUserData } from "../types/user.js";

/**
 * Find user by email
 */
export const getUserByEmail = async (email: string): Promise<User | null> => {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("email", email)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        // PGRST116 is "no rows found" which is expected
        return null;
      }
      throw error;
    }

    return data as User;
  } catch (error) {
    console.error("Error finding user by email:", error);
    throw error;
  }
};

/**
 * Get all users
 */
export const getAllUsersFromDb = async (): Promise<User[]> => {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    console.log("Raw users from DB:", JSON.stringify(data, null, 2));

    return (data as User[]) || [];
  } catch (error) {
    console.error("Error fetching all users:", error);
    throw error;
  }
};

/**
 * Get user count for a specific date range
 */
export const getUserCountByDateRange = async (
  startDate: Date,
  endDate: Date
): Promise<number> => {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", startDate.toISOString())
      .lt("created_at", endDate.toISOString());

    if (error) throw error;

    return data?.length || 0;
  } catch (error) {
    console.error("Error fetching user count by date range:", error);
    throw error;
  }
};

/**
 * Get user growth trend (current vs previous period)
 */
export const getUserGrowthTrend = async (): Promise<{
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

    // Get current month users
    const { data: currentData, error: currentError } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", currentMonthStart.toISOString());

    if (currentError) throw currentError;

    // Get previous month users
    const { data: previousData, error: previousError } = await supabaseAdmin
      .from("users")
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
    console.error("Error calculating user growth trend:", error);
    throw error;
  }
};

/**
 * Find user by email (primary key)
 */
export const getUserById = async (emailOrId: string): Promise<User | null> => {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("email", emailOrId)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw error;
    }

    return data as User;
  } catch (error) {
    console.error("Error finding user by email:", error);
    throw error;
  }
};

/**
 * Create new user in the users table
 */
export const createUser = async (userData: CreateUserData): Promise<User> => {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .insert([userData])
      .select("*")
      .single();

    if (error) throw error;
    if (!data) throw new Error("No user data returned from database");

    return data as User;
  } catch (error) {
    console.error("Error creating user:", error);
    throw error;
  }
};

/**
 * Update user by ID
 */
export const updateUser = async (
  emailOrId: string,
  updateData: UpdateUserData
): Promise<User> => {
  try {
    // Convert status to is_active boolean for database
    const dbUpdateData: any = { ...updateData };
    if (updateData.status) {
      dbUpdateData.is_active = updateData.status === "active";
      delete dbUpdateData.status;
    }

    const { data, error } = await supabaseAdmin
      .from("users")
      .update(dbUpdateData)
      .eq("email", emailOrId)
      .select("*")
      .single();

    if (error) throw error;
    if (!data) throw new Error("No user data returned from database");

    return data as User;
  } catch (error) {
    console.error("Error updating user:", error);
    throw error;
  }
};

/**
 * Delete user by email (primary key)
 */
export const deleteUser = async (emailOrId: string): Promise<User> => {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .delete()
      .eq("email", emailOrId)
      .select("*")
      .single();

    if (error) throw error;
    if (!data) throw new Error("No user data returned from database");

    return data as User;
  } catch (error) {
    console.error("Error deleting user:", error);
    throw error;
  }
};

/**
 * Remove sensitive data from user object and convert is_active to status
 */
export const sanitizeUser = (
  user: any
): (Omit<User, "password" | "is_active"> & { status: string }) | null => {
  if (!user) return null;

  console.log("Sanitizing user:", JSON.stringify(user, null, 2));

  const { password, is_active, ...sanitized } = user;

  // Convert is_active boolean to status string
  // Default to true (active) if is_active is null/undefined
  const result = {
    ...sanitized,
    status: is_active !== false ? "active" : "inactive",
  };

  console.log("Sanitized result:", JSON.stringify(result, null, 2));

  return result;
};
