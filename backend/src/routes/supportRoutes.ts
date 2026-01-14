import { Router } from "express";
import { verifyToken, asyncHandler } from "../middlewares/index.js";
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
} from "../controllers/supportController.js";

const router = Router();

// Get support ticket statistics
router.get(
  "/statistics",
  verifyToken,
  asyncHandler(getSupportTicketStatisticsController)
);

// Get all support tickets
router.get("/", verifyToken, asyncHandler(getAllSupportTicketsController));

// Get open support tickets
router.get("/open", verifyToken, asyncHandler(getOpenSupportTicketsController));

// Get support ticket by ID
router.get(
  "/:ticketId",
  verifyToken,
  asyncHandler(getSupportTicketByIdController)
);

// Get support ticket with details
router.get(
  "/:ticketId/details",
  verifyToken,
  asyncHandler(getSupportTicketWithDetailsController)
);

// Get support ticket by code
router.get(
  "/code/:ticketCode",
  verifyToken,
  asyncHandler(getSupportTicketByCodeController)
);

// Get support messages for ticket
router.get(
  "/:ticketId/messages",
  verifyToken,
  asyncHandler(getSupportMessagesController)
);

// Get support ticket events
router.get(
  "/:ticketId/events",
  verifyToken,
  asyncHandler(getSupportTicketEventsController)
);

// Get support tickets by status
router.get(
  "/status/:status",
  verifyToken,
  asyncHandler(getSupportTicketsByStatusController)
);

// Get support tickets by category
router.get(
  "/category/:category",
  verifyToken,
  asyncHandler(getSupportTicketsByCategoryController)
);

// Get support tickets assigned to user
router.get(
  "/assigned/:userId",
  verifyToken,
  asyncHandler(getSupportTicketsAssignedToController)
);

// Get support tickets created by user
router.get(
  "/created/:userId",
  verifyToken,
  asyncHandler(getSupportTicketsCreatedByController)
);

export default router;
