import { Request, Response, NextFunction } from "express";
import {
  getAllPayments,
  getPaymentById,
  getPaymentsByParentId,
  getPaymentsByStatus,
  getPaymentsByPlanType,
  getOverduePayments,
  getPaymentActivities,
  getPaymentWithActivities,
  getPaymentStatistics,
  getPaymentGrowthTrend,
} from "../models/paymentModel.js";

interface PaymentRequest extends Request {
  user?: any;
}

/**
 * Get all payments
 */
export const getAllPaymentsController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const payments = await getAllPayments();

    res.json({
      message: "Payments retrieved successfully",
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payment by ID
 */
export const getPaymentByIdController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { paymentId } = req.params;
    const payment = await getPaymentById(Number(paymentId));

    if (!payment) {
      const err = new Error("Payment not found") as Error & { status?: number };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Payment retrieved successfully",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payment with activities
 */
export const getPaymentWithActivitiesController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { paymentId } = req.params;
    const payment = await getPaymentWithActivities(Number(paymentId));

    if (!payment) {
      const err = new Error("Payment not found") as Error & { status?: number };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Payment retrieved successfully",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payments by parent ID
 */
export const getPaymentsByParentController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { parentId } = req.params;
    const payments = await getPaymentsByParentId(Number(parentId));

    res.json({
      message: "Payments retrieved successfully",
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payments by status
 */
export const getPaymentsByStatusController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status } = req.params;
    const validStatuses = ["up_to_date", "pending", "overdue"];

    if (!validStatuses.includes(status)) {
      const err = new Error(
        "Invalid status. Must be: up_to_date, pending, or overdue"
      ) as Error & { status?: number };
      err.status = 400;
      throw err;
    }

    const payments = await getPaymentsByStatus(
      status as "up_to_date" | "pending" | "overdue"
    );

    res.json({
      message: `${status} payments retrieved successfully`,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payments by plan type
 */
export const getPaymentsByPlanTypeController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { planType } = req.params;
    const payments = await getPaymentsByPlanType(planType);

    res.json({
      message: "Payments retrieved successfully",
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get overdue payments
 */
export const getOverduePaymentsController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const payments = await getOverduePayments();

    res.json({
      message: "Overdue payments retrieved successfully",
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payment activities
 */
export const getPaymentActivitiesController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { paymentId } = req.params;
    const activities = await getPaymentActivities(Number(paymentId));

    res.json({
      message: "Payment activities retrieved successfully",
      count: activities.length,
      data: activities,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payment statistics
 */
export const getPaymentStatisticsController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const stats = await getPaymentStatistics();

    res.json({
      message: "Payment statistics retrieved successfully",
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payment growth trend
 */
export const getPaymentTrendController = async (
  req: PaymentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const trend = await getPaymentGrowthTrend();

    res.json({
      message: "Payment growth trend retrieved successfully",
      data: trend,
    });
  } catch (error) {
    next(error);
  }
};
