import { Router } from "express";
import { verifyToken, asyncHandler } from "../middlewares/index.js";
import {
  getAllPaymentsController,
  getPaymentByIdController,
  getPaymentWithActivitiesController,
  getPaymentsByParentController,
  getPaymentsByStatusController,
  getPaymentsByPlanTypeController,
  getOverduePaymentsController,
  getPaymentActivitiesController,
  getPaymentStatisticsController,
  getPaymentTrendController,
} from "../controllers/paymentController.js";

const router = Router();

// Payment statistics
router.get(
  "/statistics",
  verifyToken,
  asyncHandler(getPaymentStatisticsController)
);

// Payment growth trend
router.get(
  "/trend/growth",
  verifyToken,
  asyncHandler(getPaymentTrendController)
);

// Get all payments
router.get("/", verifyToken, asyncHandler(getAllPaymentsController));

// Get overdue payments
router.get("/overdue", verifyToken, asyncHandler(getOverduePaymentsController));

// Get payment by ID
router.get("/:paymentId", verifyToken, asyncHandler(getPaymentByIdController));

// Get payment with activities
router.get(
  "/:paymentId/with-activities",
  verifyToken,
  asyncHandler(getPaymentWithActivitiesController)
);

// Get payment activities
router.get(
  "/:paymentId/activities",
  verifyToken,
  asyncHandler(getPaymentActivitiesController)
);

// Get payments by parent
router.get(
  "/parent/:parentId",
  verifyToken,
  asyncHandler(getPaymentsByParentController)
);

// Get payments by status
router.get(
  "/status/:status",
  verifyToken,
  asyncHandler(getPaymentsByStatusController)
);

// Get payments by plan type
router.get(
  "/plan/:planType",
  verifyToken,
  asyncHandler(getPaymentsByPlanTypeController)
);

export default router;
