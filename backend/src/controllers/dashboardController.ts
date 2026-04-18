import { NextFunction, Request, Response } from "express";
import { getDashboardData } from "../models/dashboardModel.js";

/**
 * Handles dashboard aggregation requests for authenticated users.
 */
export const getDashboardDataController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = await getDashboardData();

    res.json({
      message: "Dashboard data retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};
