import { Request, Response, NextFunction } from "express";
import {
  getAllBillingLearners,
  getLearnersBySchool,
  getLearnerById,
  getLearnersByGuardian,
  getAllStudentsDesktop,
  getStudentByIdDesktop,
  getStudentsByParentIdDesktop,
  getStudentsByGradeDesktop,
} from "../models/studentModel.js";

interface StudentRequest extends Request {
  user?: any;
}

/**
 * Get all billing learners
 */
export const getAllLearners = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const learners = await getAllBillingLearners();
    res.json({
      message: "Billing learners retrieved successfully",
      count: learners.length,
      data: learners,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get learners by school
 */
export const getLearnersBySchoolController = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { schoolId } = req.params;
    const learners = await getLearnersBySchool(schoolId);

    res.json({
      message: "Learners retrieved successfully",
      count: learners.length,
      data: learners,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get learner by ID
 */
export const getLearnerByIdController = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { learnerId } = req.params;
    const learner = await getLearnerById(learnerId);

    if (!learner) {
      const err = new Error("Learner not found") as Error & { status?: number };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Learner retrieved successfully",
      data: learner,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get learners by guardian
 */
export const getLearnersByGuardianController = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { guardianId } = req.params;
    const learners = await getLearnersByGuardian(guardianId);

    res.json({
      message: "Learners retrieved successfully",
      count: learners.length,
      data: learners,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all traditional students
 */
export const getAllStudentsDesktopController = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const students = await getAllStudentsDesktop();

    res.json({
      message: "Students retrieved successfully",
      count: students.length,
      data: students,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get student by ID
 */
export const getStudentByIdDesktopController = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { studentId } = req.params;
    const student = await getStudentByIdDesktop(Number(studentId));

    if (!student) {
      const err = new Error("Student not found") as Error & { status?: number };
      err.status = 404;
      throw err;
    }

    res.json({
      message: "Student retrieved successfully",
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get students by parent ID
 */
export const getStudentsByParentController = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { parentId } = req.params;
    const students = await getStudentsByParentIdDesktop(Number(parentId));

    res.json({
      message: "Students retrieved successfully",
      count: students.length,
      data: students,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get students by grade
 */
export const getStudentsByGradeController = async (
  req: StudentRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { grade } = req.params;
    const students = await getStudentsByGradeDesktop(grade);

    res.json({
      message: "Students retrieved successfully",
      count: students.length,
      data: students,
    });
  } catch (error) {
    next(error);
  }
};
