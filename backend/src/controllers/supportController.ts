import { Request, Response, NextFunction } from "express";
import {
  getAllSupportTickets,
  getSupportTicketById,
  getSupportTicketByCode,
  getSupportTicketsByStatus,
  getSupportTicketsByCategory,
  getSupportTicketsAssignedTo,
  getSupportTicketsCreatedBy,
  getSupportMessages,
  getSupportTicketEvents,
  getSupportTicketWithDetails,
  getOpenSupportTickets,
  getSupportTicketStatistics,
  updateSupportTicketStatus,
} from "../models/supportModel.js";
import type { SupportTicketStatus } from "../types/support.js";

interface SupportRequest extends Request {
  user?: any;
}

/**
 * Get all support tickets
 */
export const getAllSupportTicketsController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const tickets = await getAllSupportTickets();

    res.json({
      message: "Support tickets retrieved successfully",
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support ticket by ID
 */
export const getSupportTicketByIdController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { ticketId } = req.params;
    const ticket = await getSupportTicketById(ticketId);

    if (!ticket) {
      const err = new Error("Support ticket not found") as Error & {
        status?: number;
      };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Support ticket retrieved successfully",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support ticket with details
 */
export const getSupportTicketWithDetailsController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { ticketId } = req.params;
    const ticket = await getSupportTicketWithDetails(ticketId);

    if (!ticket) {
      const err = new Error("Support ticket not found") as Error & {
        status?: number;
      };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Support ticket with details retrieved successfully",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support ticket by code
 */
export const getSupportTicketByCodeController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { ticketCode } = req.params;
    const ticket = await getSupportTicketByCode(ticketCode);

    if (!ticket) {
      const err = new Error("Support ticket not found") as Error & {
        status?: number;
      };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Support ticket retrieved successfully",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support tickets by status
 */
export const getSupportTicketsByStatusController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status } = req.params;
    const validStatuses = ["Open", "Pending", "Resolved", "Closed"];

    if (!validStatuses.includes(status)) {
      const err = new Error(
        "Invalid status. Must be: Open, Pending, Resolved, or Closed"
      ) as Error & { status?: number };
      err.status = 400;
      throw err;
    }

    const tickets = await getSupportTicketsByStatus(
      status as "Open" | "Pending" | "Resolved" | "Closed"
    );

    res.json({
      message: `${status} support tickets retrieved successfully`,
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support tickets by category
 */
export const getSupportTicketsByCategoryController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { category } = req.params;
    const tickets = await getSupportTicketsByCategory(category);

    res.json({
      message: "Support tickets retrieved successfully",
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support tickets assigned to user
 */
export const getSupportTicketsAssignedToController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId } = req.params;
    const tickets = await getSupportTicketsAssignedTo(userId);

    res.json({
      message: "Support tickets retrieved successfully",
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support tickets created by user
 */
export const getSupportTicketsCreatedByController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId } = req.params;
    const tickets = await getSupportTicketsCreatedBy(userId);

    res.json({
      message: "Support tickets retrieved successfully",
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support messages for a ticket
 */
export const getSupportMessagesController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { ticketId } = req.params;
    const messages = await getSupportMessages(ticketId);

    res.json({
      message: "Support messages retrieved successfully",
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support ticket events
 */
export const getSupportTicketEventsController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { ticketId } = req.params;
    const events = await getSupportTicketEvents(ticketId);

    res.json({
      message: "Support ticket events retrieved successfully",
      count: events.length,
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get open support tickets
 */
export const getOpenSupportTicketsController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const tickets = await getOpenSupportTickets();

    res.json({
      message: "Open support tickets retrieved successfully",
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get support ticket statistics
 */
export const getSupportTicketStatisticsController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const stats = await getSupportTicketStatistics();

    res.json({
      message: "Support ticket statistics retrieved successfully",
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update the status of a support ticket.
 */
export const updateSupportTicketStatusController = async (
  req: SupportRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { ticketId } = req.params;
    const { status } = req.body as { status?: SupportTicketStatus };
    const validStatuses: SupportTicketStatus[] = [
      "Open",
      "Pending",
      "Resolved",
      "Closed",
    ];

    if (!status || !validStatuses.includes(status)) {
      const err = new Error(
        "Invalid status. Must be: Open, Pending, Resolved, or Closed"
      ) as Error & { status?: number };
      err.status = 400;
      throw err;
    }

    const ticket = await updateSupportTicketStatus(ticketId, status, req.user?.id);

    if (!ticket) {
      const err = new Error("Support ticket not found") as Error & {
        status?: number;
      };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Support ticket status updated successfully",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};
