import { Request, Response, NextFunction } from "express";
import {
  getAllSchools,
  getSchoolById,
  getSchoolByCode,
  getSchoolsByStatus,
  getTrialSchools,
  getSchoolWithStats,
  getAllSchoolsWithStats,
  getSchoolGrowthTrend,
} from "../models/schoolModel.js";

interface SchoolRequest extends Request {
  user?: any;
}

/**
 * Get all schools
 */
export const getAllSchoolsController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const schools = await getAllSchools();

    res.json({
      message: "Schools retrieved successfully",
      count: schools.length,
      data: schools,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all schools with statistics
 */
export const getAllSchoolsWithStatsController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const schools = await getAllSchoolsWithStats();

    res.json({
      message: "Schools with statistics retrieved successfully",
      count: schools.length,
      data: schools,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get school by ID
 */
export const getSchoolByIdController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { schoolId } = req.params;
    const school = await getSchoolById(schoolId);

    if (!school) {
      const err = new Error("School not found") as Error & { status?: number };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "School retrieved successfully",
      data: school,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get school with statistics
 */
export const getSchoolWithStatsController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { schoolId } = req.params;
    const school = await getSchoolWithStats(schoolId);

    if (!school) {
      const err = new Error("School not found") as Error & { status?: number };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "School with statistics retrieved successfully",
      data: school,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get school by code
 */
export const getSchoolByCodeController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code } = req.params;
    const school = await getSchoolByCode(code);

    if (!school) {
      const err = new Error("School not found") as Error & { status?: number };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "School retrieved successfully",
      data: school,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get schools by status
 */
export const getSchoolsByStatusController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status } = req.params;
    const validStatuses = ["trial", "active", "suspended"];

    if (!validStatuses.includes(status)) {
      const err = new Error(
        "Invalid status. Must be: trial, active, or suspended"
      ) as Error & { status?: number };
      err.status = 400;
      throw err;
    }

    const schools = await getSchoolsByStatus(
      status as "trial" | "active" | "suspended"
    );

    res.json({
      message: `${status} schools retrieved successfully`,
      count: schools.length,
      data: schools,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get trial schools
 */
export const getTrialSchoolsController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const schools = await getTrialSchools();

    res.json({
      message: "Trial schools retrieved successfully",
      count: schools.length,
      data: schools,
    });
  } catch (error) {
    next(error);
  }
};
/**
 * Get school growth trend
 */
export const getSchoolTrendController = async (
  req: SchoolRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const trend = await getSchoolGrowthTrend();

    res.json({
      message: "School growth trend retrieved successfully",
      data: trend,
    });
  } catch (error) {
    next(error);
  }
};
