import { supabaseMobile } from "../utils/dbMobile";
import { supabaseDesktop } from "../utils/dbDesktop.js";
import {
  Student,
  CreateStudentDTO,
  UpdateStudentDTO,
  BillingLearner,
  BillingStudent,
} from "../types/student";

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
      throw new Error(`Failed to fetch students: ${error.message}`);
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
      throw new Error(`Failed to fetch student: ${error.message}`);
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
      throw new Error(`Failed to fetch students: ${error.message}`);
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
      throw new Error(`Failed to fetch students: ${error.message}`);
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
      throw new Error(`Failed to create student: ${error.message}`);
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
      throw new Error(`Failed to update student: ${error.message}`);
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
      throw new Error(`Failed to delete student: ${error.message}`);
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
      throw new Error(`Failed to search students: ${error.message}`);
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
      throw new Error(`Failed to fetch students: ${error.message}`);
    }

    return data || [];
  },

  /**
   * Get recent students (last N records) from mobile database
   */
  async getRecentStudents(limit: number = 10): Promise<Student[]> {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("id, first_name, surname, grade_applied_for, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch recent students: ${error.message}`);
    }

    return (
      ((data as any[]).map(
        (s) =>
          ({
            id: s.id,
            first_name: s.first_name,
            surname: s.surname,
            grade_applied_for: s.grade_applied_for,
            created_at: s.created_at,
          } as any)
      ) as Student[]) || []
    );
  },

  /**
   * Get students count grouped by grade from mobile database
   */
  async getStudentsCountByGrade(): Promise<
    Array<{ grade: string; count: number }>
  > {
    const { data, error } = await supabaseMobile
      .from("students")
      .select("grade_applied_for");

    if (error) {
      throw new Error(`Failed to fetch students by grade: ${error.message}`);
    }

    // Count students by grade
    const gradeMap: { [key: string]: number } = {};
    (data as Array<{ grade_applied_for: string }>).forEach((student) => {
      const grade = student.grade_applied_for || "Unknown";
      gradeMap[grade] = (gradeMap[grade] || 0) + 1;
    });

    // Convert to array and sort by count descending
    const result = Object.entries(gradeMap)
      .map(([grade, count]) => ({ grade, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5); // Top 5 grades

    return result;
  },
};

// Desktop database operations - Billing Learners
export const getAllBillingLearners = async (): Promise<BillingLearner[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("billing_learners")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as BillingLearner[]) || [];
  } catch (error) {
    console.error("Error fetching billing learners:", error);
    throw error;
  }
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
