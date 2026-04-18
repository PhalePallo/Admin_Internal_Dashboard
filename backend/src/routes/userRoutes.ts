import { Router } from "express";
import {
  verifyToken,
  requireAdmin,
  asyncHandler,
} from "../middlewares/index.js";
import {
  getAllUsers,
  getPendingUserInvitations,
  getUserById,
  updateUserStatus,
  deleteUserAccount,
  getUserTrend,
  cancelUserInvitation,
  resendUserInvitation,
} from "../controllers/userController.js";

const router = Router();

/**
 * Get all users
 * GET /api/users
 */
router.get("/", verifyToken, requireAdmin, asyncHandler(getAllUsers));

/**
 * Get pending invitations
 * GET /api/users/invitations
 */
router.get(
  "/invitations",
  verifyToken,
  requireAdmin,
  asyncHandler(getPendingUserInvitations)
);

/**
 * Get user growth trend
 * GET /api/users/trend/growth
 */
router.get("/trend/growth", verifyToken, requireAdmin, asyncHandler(getUserTrend));

/**
 * Cancel a pending invitation
 * DELETE /api/users/invitations/:invitationId
 */
router.delete(
  "/invitations/:invitationId",
  verifyToken,
  requireAdmin,
  asyncHandler(cancelUserInvitation)
);

/**
 * Resend a pending invitation
 * POST /api/users/invitations/:invitationId/resend
 */
router.post(
  "/invitations/:invitationId/resend",
  verifyToken,
  requireAdmin,
  asyncHandler(resendUserInvitation)
);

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
