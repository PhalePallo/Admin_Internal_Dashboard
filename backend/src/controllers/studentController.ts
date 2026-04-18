import { Request, Response } from "express";
import { studentModel } from "../models/studentModel.js";

/**
 * Get all students
 */
export const getAllStudents = async (req: Request, res: Response) => {
  try {
    const students = await studentModel.getAllStudents();
    res.json({
      success: true,
      data: students,
      count: students.length,
    });
  } catch (error) {
    console.error("[getAllStudents] Error:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch students",
    });
  }
};

/**
 * Get a single student by ID
 */
export const getStudentById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        success: false,
        error: "Student ID is required",
      });
      return;
    }

    const student = await studentModel.getStudentById(id);
    res.json({
      success: true,
      data: student,
    });
  } catch (error) {
    console.error("[getStudentById] Error:", error);
    const statusCode =
      error instanceof Error && error.message.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch student",
    });
  }
};

/**
 * Get students by application ID
 */
export const getStudentsByApplicationId = async (
  req: Request,
  res: Response
) => {
  try {
    const { applicationId } = req.params;

    if (!applicationId) {
      res.status(400).json({
        success: false,
        error: "Application ID is required",
      });
      return;
    }

    const students = await studentModel.getStudentsByApplicationId(
      applicationId
    );
    res.json({
      success: true,
      data: students,
      count: students.length,
    });
  } catch (error) {
    console.error("[getStudentsByApplicationId] Error:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch students",
    });
  }
};

/**
 * Get students by user ID
 */
export const getStudentsByUserId = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      res.status(400).json({
        success: false,
        error: "User ID is required",
      });
      return;
    }

    const students = await studentModel.getStudentsByUserId(userId);
    res.json({
      success: true,
      data: students,
      count: students.length,
    });
  } catch (error) {
    console.error("[getStudentsByUserId] Error:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch students",
    });
  }
};

/**
 * Create a new student
 */
export const createStudent = async (req: Request, res: Response) => {
  try {
    const studentData = req.body;

    // Validate required fields
    const requiredFields = [
      "application_id",
      "surname",
      "first_name",
      "date_of_birth",
      "gender",
      "home_language",
      "id_number",
    ];

    const missingFields = requiredFields.filter((field) => !studentData[field]);

    if (missingFields.length > 0) {
      res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(", ")}`,
      });
      return;
    }

    const student = await studentModel.createStudent(studentData);
    res.status(201).json({
      success: true,
      data: student,
      message: "Student created successfully",
    });
  } catch (error) {
    console.error("[createStudent] Error:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to create student",
    });
  }
};

/**
 * Update a student
 */
export const updateStudent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (!id) {
      res.status(400).json({
        success: false,
        error: "Student ID is required",
      });
      return;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        error: "No fields to update",
      });
      return;
    }

    const student = await studentModel.updateStudent(id, updates);
    res.json({
      success: true,
      data: student,
      message: "Student updated successfully",
    });
  } catch (error) {
    console.error("[updateStudent] Error:", error);
    const statusCode =
      error instanceof Error && error.message.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to update student",
    });
  }
};

/**
 * Delete a student
 */
export const deleteStudent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        success: false,
        error: "Student ID is required",
      });
      return;
    }

    await studentModel.deleteStudent(id);
    res.json({
      success: true,
      message: "Student deleted successfully",
    });
  } catch (error) {
    console.error("[deleteStudent] Error:", error);
    const statusCode =
      error instanceof Error && error.message.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to delete student",
    });
  }
};

/**
 * Search students
 */
export const searchStudents = async (req: Request, res: Response) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== "string") {
      res.status(400).json({
        success: false,
        error: "Search query is required",
      });
      return;
    }

    const students = await studentModel.searchStudents(query);
    res.json({
      success: true,
      data: students,
      count: students.length,
    });
  } catch (error) {
    console.error("[searchStudents] Error:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to search students",
    });
  }
};

/**
 * Get students by grade
 */
export const getStudentsByGrade = async (req: Request, res: Response) => {
  try {
    const { grade } = req.params;

    if (!grade) {
      res.status(400).json({
        success: false,
        error: "Grade is required",
      });
      return;
    }

    const students = await studentModel.getStudentsByGrade(grade);
    res.json({
      success: true,
      data: students,
      count: students.length,
    });
  } catch (error) {
    console.error("[getStudentsByGrade] Error:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch students",
    });
  }
};

/**
 * Get recent students (last 10)
 */
export const getRecentStudents = async (req: Request, res: Response) => {
  try {
    const students = await studentModel.getRecentStudents(10);
    res.json({
      message: "Recent students retrieved successfully",
      count: students.length,
      data: students,
    });
  } catch (error) {
    console.error("[getRecentStudents] Error:", error);
    res.status(500).json({
      message: "Failed to fetch recent students",
      error:
        error instanceof Error ? error.message : "Failed to fetch students",
    });
  }
};

/**
 * Get students count by grade
 */
export const getStudentsByGradeCount = async (req: Request, res: Response) => {
  try {
    const gradeStats = await studentModel.getStudentsCountByGrade();
    res.json({
      message: "Students by grade retrieved successfully",
      data: gradeStats,
    });
  } catch (error) {
    console.error("[getStudentsByGradeCount] Error:", error);
    res.status(500).json({
      message: "Failed to fetch students by grade",
      error: error instanceof Error ? error.message : "Failed to fetch data",
    });
  }
};
