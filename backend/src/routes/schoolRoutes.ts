import { Router } from "express";
import { verifyToken, asyncHandler } from "../middlewares/index.js";
import {
  getAllSchoolsController,
  getAllSchoolsWithStatsController,
  getSchoolByIdController,
  getSchoolWithStatsController,
  getSchoolByCodeController,
  getSchoolsByStatusController,
  getTrialSchoolsController,
  getSchoolTrendController,
} from "../controllers/schoolController.js";

const router = Router();

// Get all schools
router.get("/", verifyToken, asyncHandler(getAllSchoolsController));

// Get school growth trend
router.get(
  "/trend/growth",
  verifyToken,
  asyncHandler(getSchoolTrendController)
);

// Get all schools with statistics
router.get(
  "/with-stats",
  verifyToken,
  asyncHandler(getAllSchoolsWithStatsController)
);

// Get trial schools
router.get("/trial", verifyToken, asyncHandler(getTrialSchoolsController));

// Get school by ID
router.get("/:schoolId", verifyToken, asyncHandler(getSchoolByIdController));

// Get school by ID with statistics
router.get(
  "/:schoolId/stats",
  verifyToken,
  asyncHandler(getSchoolWithStatsController)
);

// Get school by code
router.get("/code/:code", verifyToken, asyncHandler(getSchoolByCodeController));

// Get schools by status
router.get(
  "/status/:status",
  verifyToken,
  asyncHandler(getSchoolsByStatusController)
);

export default router;
