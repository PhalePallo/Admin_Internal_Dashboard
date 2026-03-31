// backend/src/routes/authRoutes.ts
import express, { Router, Request, Response, NextFunction } from "express";
import {
  login,
  register,
  inviteUser,
  acceptInvite,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import {
  asyncHandler,
  validateRequest,
  commonValidations,
  verifyToken,
  requireAdmin,
  loginRateLimiter,
  registerRateLimiter,
  forgotPasswordRateLimiter,
  resetPasswordRateLimiter,
} from "../middlewares/index.js";

const router: Router = express.Router();
const REGISTER_ROUTE_SUNSET = "Wed, 30 Sep 2026 00:00:00 GMT";

const markDeprecatedRegisterRoute = (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  res.setHeader("Deprecation", "true");
  res.setHeader("Sunset", REGISTER_ROUTE_SUNSET);
  res.setHeader("Link", '</api/auth/invite>; rel="successor-version"');
  res.setHeader(
    "Warning",
    '299 - "The /api/auth/register route is deprecated. Use /api/auth/invite for new internal users."'
  );
  next();
};

/**
 * POST /auth/login
 * Login user with email and password
 * Body: { email, password }
 * Returns: { token, user, message }
 */
router.post(
  "/login",
  loginRateLimiter,
  validateRequest([
    commonValidations.email,
    commonValidations.passwordRequired,
  ]),
  asyncHandler(login)
);

/**
 * POST /auth/register
 * Deprecated legacy admin registration route.
 * Retained for backward compatibility only.
 * Prefer POST /auth/invite for all new internal users.
 * Body: { email, password, role? }
 * Returns: { token, user, message }
 */
router.post(
  "/register",
  markDeprecatedRegisterRoute,
  verifyToken,
  requireAdmin,
  registerRateLimiter,
  validateRequest([
    commonValidations.email,
    commonValidations.strongPassword,
  ]),
  asyncHandler(register)
);

/**
 * POST /auth/invite
 * Send an invite email so the user can create their own password.
 * Body: { email, role }
 */
router.post(
  "/invite",
  verifyToken,
  requireAdmin,
  registerRateLimiter,
  validateRequest([commonValidations.email, commonValidations.role]),
  asyncHandler(inviteUser)
);

/**
 * POST /auth/forgot-password
 * Send reset instructions for the provided email
 */
router.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  validateRequest([commonValidations.email]),
  asyncHandler(forgotPassword)
);

/**
 * POST /auth/reset-password
 * Complete the password reset using recovery tokens
 */
router.post(
  "/reset-password",
  resetPasswordRateLimiter,
  validateRequest([commonValidations.strongPassword]),
  asyncHandler(resetPassword)
);

/**
 * POST /auth/accept-invite
 * Complete an invitation using the Supabase session tokens from the email link.
 */
router.post(
  "/accept-invite",
  resetPasswordRateLimiter,
  validateRequest([commonValidations.strongPassword]),
  asyncHandler(acceptInvite)
);

export default router;
