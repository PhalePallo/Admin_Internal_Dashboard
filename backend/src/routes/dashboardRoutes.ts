import { Router } from "express";
import { verifyToken, asyncHandler } from "../middlewares/index.js";
import { getDashboardDataController } from "../controllers/dashboardController.js";

const router = Router();

/**
 * Returns the aggregated dashboard payload used by the management console.
 */
router.get("/", verifyToken, asyncHandler(getDashboardDataController));

export default router;
