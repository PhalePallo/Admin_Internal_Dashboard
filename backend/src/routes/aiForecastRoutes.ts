import { Router } from "express";
import { asyncHandler, requireAdmin, verifyToken } from "../middlewares/index.js";
import {
  generateAiPortfolioForecastController,
  getAiHealthStatusController,
} from "../controllers/aiForecastController.js";

const router = Router();

/**
 * Reports whether the configured AI provider is reachable right now.
 */
router.get("/health", verifyToken, requireAdmin, asyncHandler(getAiHealthStatusController));

/**
 * Generates AI-backed forecast and decision-support insights using a compact
 * dashboard behavior context provided by the frontend.
 */
router.post(
  "/portfolio-forecast",
  verifyToken,
  asyncHandler(generateAiPortfolioForecastController)
);

export default router;
