import { Router } from "express";
import {
  verifyToken,
  requireAdmin,
  asyncHandler,
} from "../middlewares/index.js";
import {
  getAllUsers,
  getUserById,
  updateUserStatus,
  deleteUserAccount,
  getUserTrend,
} from "../controllers/userController.js";

const router = Router();

/**
 * Get all users
 * GET /api/users
 */
router.get("/", verifyToken, asyncHandler(getAllUsers));

/**
 * Get user growth trend
 * GET /api/users/trend/growth
 */
router.get("/trend/growth", verifyToken, asyncHandler(getUserTrend));

/**
 * Get user by ID (admin or own user)
 * GET /api/users/:id
 */
router.get("/:id", verifyToken, asyncHandler(getUserById));

/**
 * Update user status (admin only)
 * PUT /api/users/:id/status
 */
router.put(
  "/:id/status",
  verifyToken,
  requireAdmin,
  asyncHandler(updateUserStatus)
);

/**
 * Delete user (admin only)
 * DELETE /api/users/:id
 */
router.delete(
  "/:id",
  verifyToken,
  requireAdmin,
  asyncHandler(deleteUserAccount)
);

export default router;
