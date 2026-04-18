import { Router } from "express";
import { verifyToken, asyncHandler } from "../middlewares/index.js";
import { getApplicationStatsController } from "../controllers/applicationController.js";

const router = Router();

/**
 * GET /api/applications/stats - Get application statistics
 */
router.get("/stats", verifyToken, asyncHandler(getApplicationStatsController));

export default router;
