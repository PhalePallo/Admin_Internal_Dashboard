import { Request, Response, NextFunction } from "express";
import { getApplicationStats } from "../models/applicationModel.js";

/**
 * Get application statistics
 */
export const getApplicationStatsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const stats = await getApplicationStats();

    res.json({
      message: "Application statistics retrieved successfully",
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};
