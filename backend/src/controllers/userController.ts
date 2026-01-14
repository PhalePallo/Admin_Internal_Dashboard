import { Request, Response, NextFunction } from "express";
import {
  getAllUsersFromDb,
  getUserById as getUserByIdModel,
  updateUser,
  deleteUser,
  getUserGrowthTrend,
} from "../models/userModel.js";
import { sanitizeUser } from "../models/userModel.js";
import { DecodedToken } from "../middlewares/auth.js";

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
