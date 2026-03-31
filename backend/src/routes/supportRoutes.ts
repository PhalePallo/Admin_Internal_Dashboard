import { Router } from "express";
import { authorize, verifyToken, asyncHandler } from "../middlewares/index.js";
import {
  getAllSupportTicketsController,
  getSupportTicketByIdController,
  getSupportTicketWithDetailsController,
  getSupportTicketByCodeController,
  getSupportTicketsByStatusController,
  getSupportTicketsByCategoryController,
  getSupportTicketsAssignedToController,
  getSupportTicketsCreatedByController,
  getSupportMessagesController,
  getSupportTicketEventsController,
  getOpenSupportTicketsController,
  getSupportTicketStatisticsController,
  updateSupportTicketStatusController,
} from "../controllers/supportController.js";

const router = Router();

/**
 * Support statistics and queue endpoints.
 */
router.get(
  "/statistics",
  verifyToken,
  asyncHandler(getSupportTicketStatisticsController)
);

router.get("/", verifyToken, asyncHandler(getAllSupportTicketsController));

router.get("/open", verifyToken, asyncHandler(getOpenSupportTicketsController));

router.put(
  "/:ticketId/status",
  verifyToken,
  authorize("admin", "ops"),
  asyncHandler(updateSupportTicketStatusController)
);

/**
 * Support ticket detail endpoints.
 */
router.get(
  "/:ticketId",
  verifyToken,
  asyncHandler(getSupportTicketByIdController)
);

router.get(
  "/:ticketId/details",
  verifyToken,
  asyncHandler(getSupportTicketWithDetailsController)
);

router.get(
  "/code/:ticketCode",
  verifyToken,
  asyncHandler(getSupportTicketByCodeController)
);

router.get(
  "/:ticketId/messages",
  verifyToken,
  asyncHandler(getSupportMessagesController)
);

router.get(
  "/:ticketId/events",
  verifyToken,
  asyncHandler(getSupportTicketEventsController)
);

/**
 * Support ticket filtering endpoints.
 */
router.get(
  "/status/:status",
  verifyToken,
  asyncHandler(getSupportTicketsByStatusController)
);

router.get(
  "/category/:category",
  verifyToken,
  asyncHandler(getSupportTicketsByCategoryController)
);

router.get(
  "/assigned/:userId",
  verifyToken,
  asyncHandler(getSupportTicketsAssignedToController)
);

router.get(
  "/created/:userId",
  verifyToken,
  asyncHandler(getSupportTicketsCreatedByController)
);

export default router;
