// backend/src/models/userModel.ts
import type { User as AuthAdminUser } from "@supabase/supabase-js";
import { supabaseAdmin } from "../utils/db.js";
import {
  User,
  CreateUserData,
  UpdateUserData,
  PendingUserInvitation,
} from "../types/user.js";

const VALID_ROLES = ["admin", "sales", "ops"] as const;

const normalizeRole = (value?: string | null): User["role"] => {
  if (value && VALID_ROLES.includes(value as User["role"])) {
    return value as User["role"];
  }

  return "sales";
};

const isPendingInvite = (user: AuthAdminUser) =>
  Boolean(user.invited_at) &&
  !user.confirmed_at &&
  !user.email_confirmed_at &&
  !user.last_sign_in_at &&
  !user.deleted_at;

const mapPendingInvitation = (
  authUser: AuthAdminUser,
  profileByEmail: Map<string, Pick<User, "email" | "role">>
): PendingUserInvitation | null => {
  const email = authUser.email?.trim().toLowerCase();

  if (!email) {
    return null;
  }

  const linkedProfile = profileByEmail.get(email);

  return {
    id: authUser.id,
    email,
    role: normalizeRole(
      (authUser.user_metadata?.role as string | undefined) ||
        (authUser.app_metadata?.role as string | undefined) ||
        linkedProfile?.role
    ),
    invited_at: authUser.invited_at || null,
    created_at: authUser.created_at,
    confirmation_sent_at: authUser.confirmation_sent_at || null,
    last_sign_in_at: authUser.last_sign_in_at || null,
    has_profile: Boolean(linkedProfile),
  };
};

const listAllAuthUsers = async (): Promise<AuthAdminUser[]> => {
  const users: AuthAdminUser[] = [];
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw error;
    }

    users.push(...(data.users || []));

    if (!data.nextPage) {
      break;
    }

    page = data.nextPage;
  }

  return users;
};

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
    const { count, error } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", startDate.toISOString())
      .lt("created_at", endDate.toISOString());

    if (error) throw error;

    return count || 0;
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
    const { count: currentCount, error: currentError } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", currentMonthStart.toISOString());

    if (currentError) throw currentError;

    // Get previous month users
    const { count: previousCount, error: previousError } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true })
      .gte("created_at", previousMonthStart.toISOString())
      .lt("created_at", previousMonthEnd.toISOString());

    if (previousError) throw previousError;

    // Calculate percentage change
    const percentageChange =
      (previousCount || 0) > 0
        ? (((currentCount || 0) - (previousCount || 0)) / (previousCount || 0)) * 100
        : (currentCount || 0) > 0
        ? 100
        : 0;

    return {
      currentCount: currentCount || 0,
      previousCount: previousCount || 0,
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
 * Get pending invite records from Supabase Auth and enrich them with app roles where available.
 */
export const getPendingInvitations = async (): Promise<PendingUserInvitation[]> => {
  try {
    const [authUsers, profiles] = await Promise.all([
      listAllAuthUsers(),
      getAllUsersFromDb(),
    ]);

    const profileByEmail = new Map(
      profiles.map((profile) => [profile.email.trim().toLowerCase(), profile])
    );

    return authUsers
      .filter(isPendingInvite)
      .map((authUser) => mapPendingInvitation(authUser, profileByEmail))
      .filter((invitation): invitation is PendingUserInvitation => Boolean(invitation))
      .sort((left, right) => {
        const leftTime = new Date(left.invited_at || left.created_at).getTime();
        const rightTime = new Date(right.invited_at || right.created_at).getTime();
        return rightTime - leftTime;
      });
  } catch (error) {
    console.error("Error fetching pending invitations:", error);
    throw error;
  }
};

/**
 * Find a pending invitation by email address.
 */
export const getPendingInvitationByEmail = async (
  email: string
): Promise<PendingUserInvitation | null> => {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const invitations = await getPendingInvitations();

    return (
      invitations.find(
        (invitation) => invitation.email.trim().toLowerCase() === normalizedEmail
      ) || null
    );
  } catch (error) {
    console.error("Error finding pending invitation by email:", error);
    throw error;
  }
};

/**
 * Find a pending invitation by auth user id.
 */
export const getPendingInvitationById = async (
  invitationId: string
): Promise<PendingUserInvitation | null> => {
  try {
    const invitations = await getPendingInvitations();
    return invitations.find((invitation) => invitation.id === invitationId) || null;
  } catch (error) {
    console.error("Error finding pending invitation by id:", error);
    throw error;
  }
};

/**
 * Cancel an unconfirmed invitation by deleting its auth user.
 * This only applies to invite records that have not been confirmed and do not
 * have an internal user profile yet.
 */
export const cancelPendingInvitation = async (
  invitationId: string
): Promise<PendingUserInvitation> => {
  try {
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(invitationId);

    if (error) {
      throw error;
    }

    const authUser = data.user;

    if (!authUser) {
      const notFoundError = new Error("Invitation not found") as Error & {
        status?: number;
      };
      notFoundError.status = 404;
      throw notFoundError;
    }

    if (!isPendingInvite(authUser)) {
      const invalidStateError = new Error(
        "Only unconfirmed invitations can be cancelled."
      ) as Error & { status?: number };
      invalidStateError.status = 409;
      throw invalidStateError;
    }

    const email = authUser.email?.trim().toLowerCase();
    const linkedProfile = email ? await getUserByEmail(email) : null;

    if (linkedProfile) {
      const conflictError = new Error(
        "This invitation already has an internal user profile and cannot be cancelled automatically."
      ) as Error & { status?: number };
      conflictError.status = 409;
      throw conflictError;
    }

    const invitation = mapPendingInvitation(
      authUser,
      new Map<string, Pick<User, "email" | "role">>()
    );

    if (!invitation) {
      const malformedError = new Error(
        "The invitation record is missing the invited email address."
      ) as Error & { status?: number };
      malformedError.status = 400;
      throw malformedError;
    }

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
      invitationId
    );

    if (deleteError) {
      throw deleteError;
    }

    return invitation;
  } catch (error) {
    console.error("Error cancelling pending invitation:", error);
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

  const { password, password_hash, is_active, ...sanitized } = user;

  // Convert is_active boolean to status string
  // Default to true (active) if is_active is null/undefined
  return {
    ...sanitized,
    status: is_active !== false ? "active" : "inactive",
  };
};
