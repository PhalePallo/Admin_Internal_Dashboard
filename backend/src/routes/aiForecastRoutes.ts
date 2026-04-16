import { Router } from "express";
import { asyncHandler, verifyToken } from "../middlewares/index.js";
import { generateAiPortfolioForecastController } from "../controllers/aiForecastController.js";

const router = Router();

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
