import { Router } from "express";
import { verifyToken, asyncHandler } from "../middlewares/index.js";
import {
  getAllStudents,
  getStudentById,
  getStudentsByApplicationId,
  getStudentsByUserId,
  createStudent,
  updateStudent,
  deleteStudent,
  searchStudents,
  getStudentsByGrade,
  getRecentStudents,
  getStudentsByGradeCount,
} from "../controllers/studentController.js";
import {
  getAllLearners,
  getLearnersBySchoolController,
  getLearnerByIdController,
  getLearnersByGuardianController,
  getAllStudentsDesktopController,
  getStudentByIdDesktopController,
  getStudentsByParentController,
  getStudentsByGradeController,
} from "../controllers/billingStudentController.js";

const router = Router();

// Mobile Database Routes
/**
 * GET /api/students - Get all students (mobile)
 */
router.get("/", verifyToken, asyncHandler(getAllStudents));

/**
 * GET /api/students/search?query=... - Search students
 */
router.get("/search", verifyToken, asyncHandler(searchStudents));

/**
 * GET /api/students/grade/:grade - Get students by grade (mobile)
 */
router.get("/grade/:grade", verifyToken, asyncHandler(getStudentsByGrade));

/**
 * GET /api/students/recent - Get recent students
 */
router.get("/recent", verifyToken, asyncHandler(getRecentStudents));

/**
 * GET /api/students/by-grade - Get students count by grade
 */
router.get("/by-grade", verifyToken, asyncHandler(getStudentsByGradeCount));

/**
 * GET /api/students/application/:applicationId - Get students by application ID
 */
router.get(
  "/application/:applicationId",
  verifyToken,
  asyncHandler(getStudentsByApplicationId)
);

/**
 * GET /api/students/user/:userId - Get students by user ID
 */
router.get("/user/:userId", verifyToken, asyncHandler(getStudentsByUserId));

/**
 * GET /api/students/:id - Get a single student by ID
 */
router.get("/:id", verifyToken, asyncHandler(getStudentById));

/**
 * POST /api/students - Create a new student
 */
router.post("/", verifyToken, asyncHandler(createStudent));

// Desktop Database Routes - Billing
/**
 * GET /api/students/billing/learners - Get all billing learners
 */
router.get("/billing/learners", verifyToken, asyncHandler(getAllLearners));

/**
 * GET /api/students/billing/learners/school/:schoolId - Get learners by school
 */
router.get(
  "/billing/learners/school/:schoolId",
  verifyToken,
  asyncHandler(getLearnersBySchoolController)
);

/**
 * GET /api/students/billing/learners/:learnerId - Get learner by ID
 */
router.get(
  "/billing/learners/:learnerId",
  verifyToken,
  asyncHandler(getLearnerByIdController)
);

/**
 * GET /api/students/billing/learners/guardian/:guardianId - Get learners by guardian
 */
router.get(
  "/billing/learners/guardian/:guardianId",
  verifyToken,
  asyncHandler(getLearnersByGuardianController)
);

/**
 * GET /api/students/billing/all - Get all desktop students
 */
router.get(
  "/billing/all",
  verifyToken,
  asyncHandler(getAllStudentsDesktopController)
);

/**
 * GET /api/students/billing/:studentId - Get desktop student by ID
 */
router.get(
  "/billing/:studentId",
  verifyToken,
  asyncHandler(getStudentByIdDesktopController)
);

/**
 * GET /api/students/billing/parent/:parentId - Get students by parent
 */
router.get(
  "/billing/parent/:parentId",
  verifyToken,
  asyncHandler(getStudentsByParentController)
);

/**
 * GET /api/students/billing/grade/:grade - Get students by grade (desktop)
 */
router.get(
  "/billing/grade/:grade",
  verifyToken,
  asyncHandler(getStudentsByGradeController)
);

/**
 * PUT /api/students/:id - Update a student
 */
router.put("/:id", verifyToken, asyncHandler(updateStudent));

/**
 * DELETE /api/students/:id - Delete a student
 */
router.delete("/:id", verifyToken, asyncHandler(deleteStudent));

export default router;
