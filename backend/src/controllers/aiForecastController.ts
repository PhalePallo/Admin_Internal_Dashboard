import { NextFunction, Request, Response } from "express";
import {
  generateAiPortfolioForecast,
  isAiPortfolioForecastContext,
} from "../models/aiForecastModel.js";

/**
 * Generates forecasted portfolio insights and recommended actions from the
 * current dashboard behavior context.
 */
export const generateAiPortfolioForecastController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const context = req.body?.context;

    if (!isAiPortfolioForecastContext(context)) {
      res.status(400).json({
        error: "A valid AI forecast context is required.",
        requestId: req.requestId,
      });
      return;
    }

    const data = await generateAiPortfolioForecast(context);

    res.json({
      message: "AI portfolio forecast generated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};
