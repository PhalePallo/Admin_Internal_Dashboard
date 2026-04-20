import { Request, Response, NextFunction } from "express";
import {
  getAllUsersFromDb,
  getUserById as getUserByIdModel,
  updateUser,
  deleteUser,
  getUserGrowthTrend,
  getPendingInvitations,
  getPendingInvitationById,
  cancelPendingInvitation,
} from "../models/userModel.js";
import { sanitizeUser } from "../models/userModel.js";
import { DecodedToken } from "../middlewares/auth.js";
import { supabaseAdmin, hasSupabaseServiceRole } from "../utils/db.js";
import { getRedirectUrl } from "../utils/authRedirects.js";

interface UserRequest extends Request {
  user?: DecodedToken;
}

/**
 * Get all users (admin only)
 */
export const getAllUsers = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const users = await getAllUsersFromDb();

    res.json({
      message: "Users retrieved successfully",
      count: users.length,
      data: users.map((user) => sanitizeUser(user)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get pending internal user invitations (admin only).
 */
export const getPendingUserInvitations = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    console.log("Fetching pending user invitations...");
    const invitations = await getPendingInvitations();
    console.log("Pending invitations found:", invitations.length);
    console.log("Pending invitations data:", invitations);

    res.json({
      message: "Pending invitations retrieved successfully",
      count: invitations.length,
      data: invitations,
    });
  } catch (error) {
    console.error("Error fetching pending invitations:", error);
    next(error);
  }
};

/**
 * Get user by ID (admin or own user)
 */
export const getUserById = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    // Users can only view their own profile or admins can view anyone
    if (req.user?.id !== id && req.user?.role !== "admin") {
      const error = new Error("You can only view your own profile") as Error & {
        status?: number;
      };
      error.status = 403;
      throw error;
    }

    const user = await getUserByIdModel(id);

    if (!user) {
      const error = new Error("User not found") as Error & { status?: number };
      error.status = 404;
      throw error;
    }

    res.json({
      message: "User retrieved successfully",
      data: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user status (admin only)
 */
export const updateUserStatus = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate status
    if (!status || !["active", "inactive"].includes(status)) {
      const error = new Error(
        "Invalid status. Must be 'active' or 'inactive'"
      ) as Error & { status?: number };
      error.status = 400;
      throw error;
    }

    const user = await updateUser(id, { status });

    res.json({
      message: "User status updated successfully",
      data: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user account (admin only)
 */
export const deleteUserAccount = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (req.user?.id === id) {
      const error = new Error("You cannot delete your own account") as Error & {
        status?: number;
      };
      error.status = 400;
      throw error;
    }

    const deletedUser = await deleteUser(id);

    res.json({
      message: "User deleted successfully",
      data: sanitizeUser(deletedUser),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel a pending invitation (admin only).
 */
export const cancelUserInvitation = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { invitationId } = req.params;

    const cancelledInvitation = await cancelPendingInvitation(invitationId);

    res.json({
      message: "Invitation cancelled successfully",
      data: cancelledInvitation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Resend a pending invitation (admin only).
 */
export const resendUserInvitation = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { invitationId } = req.params;

    if (!hasSupabaseServiceRole) {
      const error = new Error(
        "User invitations require SUPABASE_SERVICE_ROLE_KEY to be configured."
      ) as Error & { status?: number };
      error.status = 500;
      throw error;
    }

    const invitation = await getPendingInvitationById(invitationId);

    if (!invitation) {
      const error = new Error("Pending invitation not found") as Error & {
        status?: number;
      };
      error.status = 404;
      throw error;
    }

    if (invitation.has_profile) {
      const error = new Error(
        "This invitation already has an internal user profile and cannot be resent automatically."
      ) as Error & { status?: number };
      error.status = 409;
      throw error;
    }

    const { error: resendError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      invitation.email,
      {
        data: { role: invitation.role },
        redirectTo: getRedirectUrl(
          req,
          "/accept-invite",
          "INVITE_REDIRECT_URL"
        ),
      }
    );

    if (resendError) {
      const normalizedMessage = resendError.message?.toLowerCase() || "";

      if (
        resendError.status === 429 ||
        resendError.code === "over_email_send_rate_limit" ||
        normalizedMessage.includes("rate limit")
      ) {
        const error = new Error(
          "Email sending is temporarily rate limited by Supabase. Please wait a few minutes before retrying."
        ) as Error & { status?: number };
        error.status = 429;
        throw error;
      }

      const error = new Error(
        "Supabase could not resend this invite while the current invitation remains active. Cancel the invite and send a new one if the user cannot access the original email."
      ) as Error & { status?: number };
      error.status = 409;
      throw error;
    }

    const refreshedInvitation = await getPendingInvitationById(invitationId);

    res.json({
      message: "Invitation email sent again.",
      data: refreshedInvitation || invitation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user growth trend (admin only)
 */
export const getUserTrend = async (
  req: UserRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const trend = await getUserGrowthTrend();

    res.json({
      message: "User growth trend retrieved successfully",
      data: trend,
    });
  } catch (error) {
    next(error);
  }
};
