import { supabaseMobile } from "../utils/dbMobile.js";
import { supabaseDesktop } from "../utils/dbDesktop.js";
import {
  hasDirectorySupabaseConfig,
  supabaseDirectory,
} from "../utils/dbDirectory.js";
import {
  Student,
  RecentStudentRecord,
  CreateStudentDTO,
  UpdateStudentDTO,
  BillingLearner,
  BillingStudent,
} from "../types/student.js";

type SupabaseErrorShape = {
  message?: string;
  code?: string;
  hint?: string;
  details?: unknown;
};

interface StudentModelError extends Error {
  code?: string;
  hint?: string;
  details?: unknown;
}

type DirectoryStudentRow = Record<string, unknown>;

const DIRECTORY_PROJECT_STUDENT_TABLES = ["Students", "students"] as const;
const LEGACY_DIRECTORY_STUDENT_TABLES = [
  "students",
  "Students",
  "student",
  "Student",
] as const;
const MISSING_TABLE_ERROR_CODE = "PGRST205";
const DIRECTORY_PAGE_SIZE = 1000;

const toStudentModelError = (message: string, error: SupabaseErrorShape) => {
  const wrappedError = new Error(message) as StudentModelError;
  wrappedError.code = error.code;
  wrappedError.hint = error.hint;
  wrappedError.details = error.details;
  return wrappedError;
};

const getScalarString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }

  return null;
};

const getTimestampValue = (row: DirectoryStudentRow) =>
  getScalarString(
    row.created_at,
    row.createdAt,
    row.updated_at,
    row.updatedAt
  );

const getSortableTimestamp = (row: DirectoryStudentRow) => {
  const timestamp = getTimestampValue(row);

  if (!timestamp) {
    return 0;
  }

  const parsed = new Date(timestamp).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
};

const splitStudentName = (fullName: string | null) => {
  if (!fullName) {
    return {
      first_name: "Student",
      surname: "",
    };
  }

  const nameParts = fullName
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (nameParts.length === 0) {
    return {
      first_name: "Student",
      surname: "",
    };
  }

  if (nameParts.length === 1) {
    return {
      first_name: nameParts[0],
      surname: "",
    };
  }

  return {
    first_name: nameParts[0],
    surname: nameParts.slice(1).join(" "),
  };
};

const normalizeRecentStudent = (row: DirectoryStudentRow): RecentStudentRecord => {
  const combinedName = [getScalarString(row.name), getScalarString(row.surname)]
    .filter(Boolean)
    .join(" ");
  const fullName =
    getScalarString(
      combinedName,
      row.name,
      row.student_name,
      row.studentName,
      [row.first_name, row.surname].filter(Boolean).join(" ")
    ) || "Student";
  const { first_name, surname } = splitStudentName(fullName);

  return {
    id: getScalarString(row.id, row.student_id) || "unknown-student",
    first_name,
    surname,
    grade_applied_for:
      getScalarString(row.grade, row.grade_applied_for, row.gradeAppliedFor) ||
      null,
    created_at: getTimestampValue(row),
  };
};

const fetchAllRowsFromTable = async (
  tableName: string
): Promise<DirectoryStudentRow[]> => {
  const client = supabaseDirectory ?? supabaseDesktop;
  const rows: DirectoryStudentRow[] = [];
  let from = 0;

  while (true) {
    const to = from + DIRECTORY_PAGE_SIZE - 1;
    const { data, error } = await client
      .from(tableName)
      .select("*")
      .range(from, to);

    if (error) {
      throw error;
    }

    const page = (data as DirectoryStudentRow[]) || [];
    rows.push(...page);

    if (page.length < DIRECTORY_PAGE_SIZE) {
      return rows;
    }

    from += DIRECTORY_PAGE_SIZE;
  }
};

const fetchDirectoryStudentRows = async (): Promise<DirectoryStudentRow[]> => {
  const candidateTables = hasDirectorySupabaseConfig
    ? DIRECTORY_PROJECT_STUDENT_TABLES
    : LEGACY_DIRECTORY_STUDENT_TABLES;
  let lastError: unknown = null;

  for (const tableName of candidateTables) {
    try {
      return await fetchAllRowsFromTable(tableName);
    } catch (error) {
      const supabaseError = error as SupabaseErrorShape;

      if (supabaseError.code !== MISSING_TABLE_ERROR_CODE) {
        throw error;
      }

      lastError = error;
    }
  }

  if (lastError) {
    throw lastError;
  }

  return [];
};

// Mobile database operations
export const studentModel = {
  /**
   * Get all students
   */
  async getAllStudents(): Promise<Student[]> {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw toStudentModelError(
        `Failed to fetch students: ${error.message}`,
        error
      );
    }

    return data || [];
  },

  /**
   * Get a single student by ID
   */
  async getStudentById(id: string): Promise<Student> {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      throw toStudentModelError(
        `Failed to fetch student: ${error.message}`,
        error
      );
    }

    if (!data) {
      throw new Error("Student not found");
    }

    return data;
  },

  /**
   * Get students by application ID
   */
  async getStudentsByApplicationId(applicationId: string): Promise<Student[]> {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("*")
      .eq("application_id", applicationId)
      .order("created_at", { ascending: false });

    if (error) {
      throw toStudentModelError(
        `Failed to fetch students: ${error.message}`,
        error
      );
    }

    return data || [];
  },

  /**
   * Get students by user ID
   */
  async getStudentsByUserId(userId: string): Promise<Student[]> {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw toStudentModelError(
        `Failed to fetch students: ${error.message}`,
        error
      );
    }

    return data || [];
  },

  /**
   * Create a new student
   */
  async createStudent(studentData: CreateStudentDTO): Promise<Student> {
    const { data, error } = await supabaseMobile
      .from("students")
      .insert([studentData])
      .select()
      .single();

    if (error) {
      throw toStudentModelError(
        `Failed to create student: ${error.message}`,
        error
      );
    }

    if (!data) {
      throw new Error("Failed to create student");
    }

    return data;
  },

  /**
   * Update a student
   */
  async updateStudent(id: string, updates: UpdateStudentDTO): Promise<Student> {
    const { data, error } = await supabaseMobile
      .from("students")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw toStudentModelError(
        `Failed to update student: ${error.message}`,
        error
      );
    }

    if (!data) {
      throw new Error("Student not found");
    }

    return data;
  },

  /**
   * Delete a student
   */
  async deleteStudent(id: string): Promise<void> {
    const { error } = await supabaseMobile
      .from("students")
      .delete()
      .eq("id", id);

    if (error) {
      throw toStudentModelError(
        `Failed to delete student: ${error.message}`,
        error
      );
    }
  },

  /**
   * Search students by name or ID number
   */
  async searchStudents(query: string): Promise<Student[]> {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("*")
      .or(
        `first_name.ilike.%${query}%,surname.ilike.%${query}%,id_number.ilike.%${query}%,email.ilike.%${query}%`
      )
      .order("created_at", { ascending: false });

    if (error) {
      throw toStudentModelError(
        `Failed to search students: ${error.message}`,
        error
      );
    }

    return data || [];
  },

  /**
   * Get students by grade
   */
  async getStudentsByGrade(grade: string): Promise<Student[]> {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("*")
      .eq("grade_applied_for", grade)
      .order("created_at", { ascending: false });

    if (error) {
      throw toStudentModelError(
        `Failed to fetch students: ${error.message}`,
        error
      );
    }

    return data || [];
  },

  /**
   * Get recent students from the directory-style Students table shown in the
   * management workspace and map them back into the dashboard contract.
   */
  async getRecentStudents(limit: number = 10): Promise<RecentStudentRecord[]> {
    try {
      const rows = await fetchDirectoryStudentRows();

      return rows
        .sort(
          (left, right) => getSortableTimestamp(right) - getSortableTimestamp(left)
        )
        .slice(0, limit)
        .map(normalizeRecentStudent);
    } catch (error) {
      const supabaseError = error as SupabaseErrorShape;
      throw toStudentModelError(
        `Failed to fetch recent students: ${
          supabaseError.message || "Unknown students table error"
        }`,
        supabaseError
      );
    }
  },

  /**
   * Get students count grouped by grade from the directory-style Students table.
   */
  async getStudentsCountByGrade(): Promise<
    Array<{ grade: string; count: number }>
  > {
    try {
      const rows = await fetchDirectoryStudentRows();

      const gradeMap: { [key: string]: number } = {};
      rows.forEach((student) => {
        const grade =
          getScalarString(
            student.grade,
            student.grade_applied_for,
            student.gradeAppliedFor
          ) || "Unknown";
        gradeMap[grade] = (gradeMap[grade] || 0) + 1;
      });

      return Object.entries(gradeMap)
        .map(([grade, count]) => ({ grade, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    } catch (error) {
      const supabaseError = error as SupabaseErrorShape;
      throw toStudentModelError(
        `Failed to fetch students by grade: ${
          supabaseError.message || "Unknown students table error"
        }`,
        supabaseError
      );
    }
  },
};

// Desktop database operations - Billing Learners
export const getAllBillingLearners = async (): Promise<BillingLearner[]> => {
  const { data, error } = await supabaseDesktop
    .from("billing_learners")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as BillingLearner[]) || [];
};

export const getLearnersBySchool = async (
  schoolId: string
): Promise<BillingLearner[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("billing_learners")
      .select("*")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as BillingLearner[]) || [];
  } catch (error) {
    console.error(`Error fetching learners for school ${schoolId}:`, error);
    throw error;
  }
};

export const getLearnerById = async (
  learnerId: string
): Promise<BillingLearner | null> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("billing_learners")
      .select("*")
      .eq("id", learnerId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return (data as BillingLearner) || null;
  } catch (error) {
    console.error(`Error fetching learner ${learnerId}:`, error);
    throw error;
  }
};

export const getLearnersByGuardian = async (
  guardianId: string
): Promise<BillingLearner[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("billing_learners")
      .select("*")
      .eq("guardian_id", guardianId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as BillingLearner[]) || [];
  } catch (error) {
    console.error(`Error fetching learners for guardian ${guardianId}:`, error);
    throw error;
  }
};

// Desktop database operations - Traditional Students
export const getAllStudentsDesktop = async (): Promise<BillingStudent[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("student")
      .select("*")
      .order("student_id", { ascending: false });

    if (error) throw error;
    return (data as BillingStudent[]) || [];
  } catch (error) {
    console.error("Error fetching students:", error);
    throw error;
  }
};

export const getStudentByIdDesktop = async (
  studentId: number
): Promise<BillingStudent | null> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("student")
      .select("*")
      .eq("student_id", studentId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return (data as BillingStudent) || null;
  } catch (error) {
    console.error(`Error fetching student ${studentId}:`, error);
    throw error;
  }
};

export const getStudentsByParentIdDesktop = async (
  parentId: number
): Promise<BillingStudent[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("student")
      .select("*")
      .eq("parent_id", parentId)
      .order("student_id", { ascending: false });

    if (error) throw error;
    return (data as BillingStudent[]) || [];
  } catch (error) {
    console.error(`Error fetching students for parent ${parentId}:`, error);
    throw error;
  }
};

export const getStudentsByGradeDesktop = async (
  grade: string
): Promise<BillingStudent[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("student")
      .select("*")
      .eq("grade", grade)
      .order("student_id", { ascending: false });

    if (error) throw error;
    return (data as BillingStudent[]) || [];
  } catch (error) {
    console.error(`Error fetching students for grade ${grade}:`, error);
    throw error;
  }
};
