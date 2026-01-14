// src/utils/api.ts
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api";

/**
 * Get JWT token from localStorage
 */
function getToken(): string | null {
  try {
    // Try both possible token keys (authToken from login, or token from elsewhere)
    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token");
    return token;
  } catch {
    return null;
  }
}

/**
 * Generic API fetch function
 */
async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options?.headers || {});

  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const url = `${API_BASE_URL}${endpoint}`;
  console.log(`[API] Fetching ${endpoint}`, { url, hasToken: !!token });

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    console.log(`[API] Response status for ${endpoint}:`, response.status);

    // Handle 401 - only redirect if no token was available
    if (response.status === 401) {
      if (!token) {
        // No token available, user needs to login
        console.warn("[API] No token, redirecting to login");
        localStorage.clear();
        window.location.href = "/login";
        throw new Error("Unauthorized - redirecting to login");
      } else {
        // Token exists but is invalid/expired, throw error without redirecting
        console.warn("[API] Token exists but is invalid/expired");
        throw new Error("Your session has expired. Please login again.");
      }
    }

    const data = await response.json();
    console.log(`[API] Response data for ${endpoint}:`, data);

    if (!response.ok) {
      const errorMsg =
        data.error || data.message || `API Error: ${response.status}`;
      console.error(`[API] Error response for ${endpoint}:`, errorMsg);
      throw new Error(errorMsg);
    }

    return data as T;
  } catch (error) {
    console.error(`[API] Error [${endpoint}]:`, error);
    throw error;
  }
}

// ============ USER API ENDPOINTS ============

/**
 * Get all users (admin only)
 */
export async function getAllUsers() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: Array<{
      email: string;
      role: "admin" | "sales" | "ops";
      status: "active" | "inactive";
      created_at: string;
    }>;
  }>("/users");

  console.log("getAllUsers response:", response);
  return response;
}

/**
 * Get user growth trend
 */
export async function getUserTrend() {
  const response = await apiFetch<{
    message: string;
    data: {
      currentCount: number;
      previousCount: number;
      percentageChange: number;
    };
  }>("/users/trend/growth");

  console.log("getUserTrend response:", response);
  return response.data;
}

/**
 * Get user by email
 */
export async function getUser(email: string) {
  return apiFetch<{
    message: string;
    data: {
      email: string;
      role: "admin" | "sales" | "ops";
      status: "active" | "inactive";
      created_at: string;
    };
  }>(`/users/${email}`);
}

/**
 * Update user status
 */
export async function updateUserStatus(
  email: string,
  status: "active" | "inactive"
) {
  return apiFetch<{
    message: string;
    data: {
      email: string;
      role: "admin" | "sales" | "ops";
      status: "active" | "inactive";
    };
  }>(`/users/${email}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

/**
 * Delete user by email
 */
export async function deleteUser(email: string) {
  return apiFetch<{
    message: string;
    data: {
      email: string;
    };
  }>(`/users/${email}`, {
    method: "DELETE",
  });
}

/**
 * Create new user (admin only)
 */
export async function createUser(
  email: string,
  password: string,
  role: string = "ops"
) {
  return apiFetch<{
    message: string;
    data: {
      email: string;
      role: "admin" | "sales" | "ops";
      status: "active" | "inactive";
      created_at: string;
    };
  }>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, role }),
  });
}
// ============ STUDENT ENDPOINTS (Mobile Database) ============

export interface Student {
  id: string;
  application_id: string;
  surname: string;
  first_name: string;
  middle_name?: string;
  preferred_name?: string;
  date_of_birth: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  home_language: string;
  id_number: string;
  previous_grade?: string;
  grade_applied_for?: string;
  previous_school?: string;
  email?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
  monthly_fee?: number;
  user_id?: string;
}

/**
 * Get all students
 */
export async function getAllStudents() {
  return apiFetch<{
    success: boolean;
    data: Student[];
    count: number;
  }>("/students", {
    method: "GET",
  });
}

/**
 * Get a single student by ID
 */
export async function getStudentById(id: string) {
  return apiFetch<{
    success: boolean;
    data: Student;
  }>(`/students/${id}`, {
    method: "GET",
  });
}

/**
 * Get students by application ID
 */
export async function getStudentsByApplicationId(applicationId: string) {
  return apiFetch<{
    success: boolean;
    data: Student[];
    count: number;
  }>(`/students/application/${applicationId}`, {
    method: "GET",
  });
}

/**
 * Get students by user ID
 */
export async function getStudentsByUserId(userId: string) {
  return apiFetch<{
    success: boolean;
    data: Student[];
    count: number;
  }>(`/students/user/${userId}`, {
    method: "GET",
  });
}

/**
 * Get students by grade
 */
export async function getStudentsByGrade(grade: string) {
  return apiFetch<{
    success: boolean;
    data: Student[];
    count: number;
  }>(`/students/grade/${grade}`, {
    method: "GET",
  });
}

/**
 * Search students by name, email, or ID number
 */
export async function searchStudents(query: string) {
  return apiFetch<{
    success: boolean;
    data: Student[];
    count: number;
  }>(`/students/search?query=${encodeURIComponent(query)}`, {
    method: "GET",
  });
}

/**
 * Create a new student
 */
export async function createStudent(
  studentData: Omit<Student, "id" | "created_at" | "updated_at">
) {
  return apiFetch<{
    success: boolean;
    data: Student;
    message: string;
  }>("/students", {
    method: "POST",
    body: JSON.stringify(studentData),
  });
}

/**
 * Update a student
 */
export async function updateStudent(id: string, updates: Partial<Student>) {
  return apiFetch<{
    success: boolean;
    data: Student;
    message: string;
  }>(`/students/${id}`, {
    method: "PUT",
    body: JSON.stringify(updates),
  });
}

/**
 * Delete a student
 */
export async function deleteStudent(id: string) {
  return apiFetch<{
    success: boolean;
    message: string;
  }>(`/students/${id}`, {
    method: "DELETE",
  });
}
// ============ SCHOOL ENDPOINTS (Desktop Database) ============

/**
 * Get all schools
 */
export async function getAllSchools() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: Array<{
      id: string;
      name: string;
      code: string;
      status: "trial" | "active" | "suspended";
      created_at: string;
    }>;
  }>("/schools");

  console.log("getAllSchools response:", response);
  return response;
}

// ============ PAYMENT ENDPOINTS (Desktop Database) ============

/**
 * Get payment statistics
 */
export async function getPaymentStatistics() {
  const response = await apiFetch<{
    message: string;
    data: {
      total_payments: number;
      total_amount_due: number;
      total_amount_paid: number;
      pending_count: number;
      overdue_count: number;
      up_to_date_count: number;
    };
  }>("/payments/statistics");

  console.log("getPaymentStatistics response:", response);
  return response.data;
}

/**
 * Get school growth trend
 */
export async function getSchoolTrend() {
  const response = await apiFetch<{
    message: string;
    data: {
      currentCount: number;
      previousCount: number;
      percentageChange: number;
    };
  }>("/schools/trend/growth");

  console.log("getSchoolTrend response:", response);
  return response.data;
}

/**
 * Get payment growth trend
 */
export async function getPaymentTrend() {
  const response = await apiFetch<{
    message: string;
    data: {
      currentTotal: number;
      previousTotal: number;
      percentageChange: number;
    };
  }>("/payments/trend/growth");

  console.log("getPaymentTrend response:", response);
  return response.data;
}

// ============ MOBILE DATABASE ENDPOINTS ============

/**
 * Get recent students (last 10)
 */
export async function getRecentStudents() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: Array<{
      id: string;
      first_name: string;
      surname: string;
      grade_applied_for: string;
      created_at: string;
    }>;
  }>("/students/recent");

  console.log("getRecentStudents response:", response);
  return response.data || [];
}

/**
 * Get schools with student counts from applications
 */
export async function getTopSchools() {
  const response = await apiFetch<{
    message: string;
    data: Array<{
      grade: string;
      count: number;
    }>;
  }>("/students/by-grade");

  console.log("getTopSchools response:", response);
  return response.data || [];
}

/**
 * Get application and payment statistics
 */
export async function getApplicationStats() {
  const response = await apiFetch<{
    message: string;
    data: {
      total_applications: number;
      submitted_count: number;
      completed_count: number;
      total_students: number;
    };
  }>("/applications/stats");

  console.log("getApplicationStats response:", response);
  return response.data;
}
