// backend/src/routes/authRoutes.ts
import express, { Router } from "express";
import { login, register } from "../controllers/authController.js";
import {
  asyncHandler,
  validateRequest,
  commonValidations,
} from "../middlewares/index.js";

const router: Router = express.Router();

/**
 * POST /auth/login
 * Login user with email and password
 * Body: { email, password }
 * Returns: { token, user, message }
 */
router.post(
  "/login",
  //validateRequest([commonValidations.email, commonValidations.password]),
  asyncHandler(login)
);

/**
 * POST /auth/register
 * Register new user with email and password
 * Body: { email, password, role? }
 * Returns: { token, user, message }
 */
router.post(
  "/register",
  validateRequest([commonValidations.email, commonValidations.password]),
  asyncHandler(register)
);

export default router;
