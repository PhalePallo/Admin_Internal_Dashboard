import { clearAuthSession, getStoredToken } from "./auth";

const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();
export const API_BASE_URL =
  configuredApiBaseUrl && configuredApiBaseUrl.length > 0
    ? configuredApiBaseUrl.replace(/\/$/, "")
    : "/api";

export interface PaymentRecord {
  id: number;
  parent_id: number | null;
  parent_name: string;
  student_name: string;
  plan_type:
    | "pay_monthly"
    | "pay_per_term"
    | "pay_once_per_year"
    | "buy_now_pay_later"
    | "forward_funding"
    | "sibling_benefit";
  status: "up_to_date" | "pending" | "overdue";
  next_due_date: string | null;
  amount_due: number;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
  last_sync_at: string | null;
  last_payment_date: string | null;
  netcash_reference: string | null;
  amount_paid: number;
  transaction_id: string | null;
}

export interface SchoolRecord {
  id: string;
  name: string;
  code: string;
  trial_days: number;
  trial_starts_at: string | null;
  trial_ends_at: string | null;
  status: "trial" | "active" | "suspended";
  created_at: string;
  updated_at: string;
  auth_user_id: string | null;
  admin_name?: string | null;
  admin_email?: string | null;
}

export interface BillingLearnerRecord {
  id: string;
  guardian_id: string | null;
  first_name: string;
  last_name: string;
  status: "active" | "inactive" | "graduated";
  school_id: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentActivityRecord {
  id: number;
  payment_id: number;
  activity_type: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface SupportTicketRecord {
  id: string;
  seq: number;
  ticket_code: string | null;
  category: string;
  subject: string;
  description: string;
  status: "Open" | "Pending" | "Resolved" | "Closed";
  created_by: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export type SupportTicketStatus = SupportTicketRecord["status"];

export interface SupportTicketStatistics {
  total_tickets: number;
  open_count: number;
  pending_count: number;
  resolved_count: number;
  closed_count: number;
}

export interface SupportTicketEventRecord {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type: "created" | "status_changed" | "assigned" | "message" | "attachment";
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface DashboardDataResponse {
  users: {
    totalCount: number;
    trend: {
      currentCount: number;
      previousCount: number;
      percentageChange: number;
    };
  };
  students: {
    recent: Array<{
      id: string;
      first_name: string;
      surname: string;
      grade_applied_for?: string;
      created_at: string;
    }>;
    applicationStats: {
      total_applications: number;
      submitted_count: number;
      completed_count: number;
      total_students: number;
    };
  };
  schools: SchoolRecord[];
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
  paymentActivities: PaymentActivityRecord[];
  supportTickets: SupportTicketRecord[];
  supportTicketStats: SupportTicketStatistics;
  supportTicketEvents: SupportTicketEventRecord[];
}

export class ApiError extends Error {
  status: number;
  retryAfter?: number;
  details?: unknown;

  constructor(
    message: string,
    options?: { status?: number; retryAfter?: number; details?: unknown }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status ?? 500;
    this.retryAfter = options?.retryAfter;
    this.details = options?.details;
  }
}

/**
 * Returns the current JWT from the active auth session store.
 */
function getToken(): string | null {
  try {
    return getStoredToken();
  } catch {
    return null;
  }
}

export interface AuthResponse {
  token?: string;
  user?: {
    id?: string;
    email: string;
    role: "admin" | "sales" | "ops";
    created_at?: string;
    updated_at?: string;
  };
  message?: string;
  error?: string;
  details?: string;
}

export interface InviteUserResponse {
  message?: string;
  invitedUser?: {
    email: string;
    role: "admin" | "sales" | "ops";
    invited_at?: string;
  };
}

export interface PendingInvitationRecord {
  id: string;
  email: string;
  role: "admin" | "sales" | "ops";
  invited_at: string | null;
  created_at: string;
  confirmation_sent_at?: string | null;
  last_sign_in_at?: string | null;
  has_profile: boolean;
}

/**
 * Performs an authenticated API request and normalizes transport errors.
 */
async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = getToken();
  const isPublicAuthRequest = endpoint.startsWith("/auth/");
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

    const data = await response
      .json()
      .catch(() => ({ error: `API Error: ${response.status}` }));
    console.log(`[API] Response data for ${endpoint}:`, data);

    if (response.status === 401 && !isPublicAuthRequest) {
      console.warn("[API] Unauthorized response, redirecting to login");
      await clearAuthSession();
      window.location.href = "/login";
      throw new ApiError("Your session has expired. Please login again.", {
        status: 401,
        details: data.details,
      });
    }

    if (!response.ok) {
      const validationMessage =
        Array.isArray(data.details) && data.details.length > 0
          ? data.details[0]?.message
          : undefined;
      const retryAfterValue = Number(
        data.retryAfter ?? response.headers.get("Retry-After") ?? undefined
      );
      const errorMsg =
        validationMessage ||
        data.error ||
        data.message ||
        `API Error: ${response.status}`;
      console.error(`[API] Error response for ${endpoint}:`, errorMsg);
      throw new ApiError(errorMsg, {
        status: response.status,
        retryAfter: Number.isFinite(retryAfterValue)
          ? retryAfterValue
          : undefined,
        details: data.details,
      });
    }

    return data as T;
  } catch (error) {
    console.error(`[API] Error [${endpoint}]:`, error);
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof TypeError && error.message === "Failed to fetch") {
      throw new ApiError(
        "Unable to reach the server. Check that the backend is running and that this app origin is allowed.",
        { status: 0 }
      );
    }
    throw new ApiError(
      error instanceof Error ? error.message : "Unexpected API error",
      { status: 500 }
    );
  }
}

/**
 * User endpoints.
 */

/**
 * Logs a user in with an email and password.
 */
export async function loginUser(email: string, password: string) {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

/**
 * Requests password reset instructions for the given email address.
 */
export async function requestPasswordReset(email: string) {
  return apiFetch<{
    message: string;
  }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

/**
 * Completes password reset using recovery tokens from the email link.
 */
export async function resetPasswordWithRecovery(
  accessToken: string,
  refreshToken: string,
  password: string
) {
  return apiFetch<{
    message: string;
  }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ accessToken, refreshToken, password }),
  });
}

/**
 * Fetches all users.
 *
 * Intended for admin-facing user management screens.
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
 * Fetches pending internal user invitations.
 */
export async function getPendingInvitations() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: PendingInvitationRecord[];
  }>("/users/invitations");

  console.log("getPendingInvitations response:", response);
  return response;
}

/**
 * Fetches the user growth trend summary.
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
 * Fetches a single user by email address.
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
 * Updates a user's active status.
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
 * Cancels a pending internal user invitation.
 */
export async function cancelPendingInvitation(invitationId: string) {
  return apiFetch<{
    message: string;
    data: PendingInvitationRecord;
  }>(`/users/invitations/${invitationId}`, {
    method: "DELETE",
  });
}

/**
 * Resends a pending internal user invitation email.
 */
export async function resendPendingInvitation(invitationId: string) {
  return apiFetch<{
    message: string;
    data: PendingInvitationRecord;
  }>(`/users/invitations/${invitationId}/resend`, {
    method: "POST",
  });
}

/**
 * Deletes a user by email address.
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
 * Sends an invitation email for a new internal user.
 */
export async function inviteUser(
  email: string,
  role: "admin" | "sales" | "ops" = "ops"
) {
  return apiFetch<InviteUserResponse>("/auth/invite", {
    method: "POST",
    body: JSON.stringify({ email, role }),
  });
}

/**
 * Completes an invited user's account setup and returns an app session.
 */
export async function acceptInvite(
  accessToken: string,
  refreshToken: string,
  password: string
) {
  return apiFetch<AuthResponse>("/auth/accept-invite", {
    method: "POST",
    body: JSON.stringify({ accessToken, refreshToken, password }),
  });
}
/**
 * Student endpoints backed by the mobile database.
 */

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
 * Fetches all students.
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
 * Fetches a single student by ID.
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
 * Fetches students for an application ID.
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
 * Fetches students linked to a user ID.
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
 * Fetches students by grade.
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
 * Searches students by name, email, or ID number.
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
 * Creates a new student record.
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
 * Updates a student record.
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
 * Deletes a student record.
 */
export async function deleteStudent(id: string) {
  return apiFetch<{
    success: boolean;
    message: string;
  }>(`/students/${id}`, {
    method: "DELETE",
  });
}
/**
 * School and dashboard endpoints backed by the desktop database.
 */

/**
 * Fetches all schools.
 */
export async function getAllSchools() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: SchoolRecord[];
  }>("/schools");

  console.log("getAllSchools response:", response);
  return response;
}

/**
 * Fetches all billing learners linked to desktop school billing.
 */
export async function getAllBillingLearners() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: BillingLearnerRecord[];
  }>("/students/billing/learners");

  console.log("getAllBillingLearners response:", response);
  return response;
}

/**
 * Fetches the aggregated live dashboard payload.
 */
export async function getDashboardData() {
  const response = await apiFetch<{
    message: string;
    data: DashboardDataResponse;
  }>("/dashboard");

  console.log("getDashboardData response:", response);
  return response.data;
}

/**
 * Payment endpoints backed by the desktop database.
 */

/**
 * Fetches all payment records.
 */
export async function getAllPayments() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: PaymentRecord[];
  }>("/payments");

  console.log("getAllPayments response:", response);
  return response;
}

/**
 * Fetches the payment statistics summary.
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
 * Fetches the school growth trend summary.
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
 * Fetches the payment growth trend summary.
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

/**
 * Additional mobile database endpoints used by the dashboard.
 */

/**
 * Fetches the most recent students.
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
 * Fetches grade-based student counts used for school summaries.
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
 * Fetches application statistics.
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

/**
 * Support endpoints backed by the desktop database.
 */

/**
 * Fetches all support tickets.
 */
export async function getAllSupportTickets() {
  const response = await apiFetch<{
    message: string;
    count: number;
    data: SupportTicketRecord[];
  }>("/support");

  console.log("getAllSupportTickets response:", response);
  return response;
}

/**
 * Fetches support ticket statistics.
 */
export async function getSupportTicketStatistics() {
  const response = await apiFetch<{
    message: string;
    data: SupportTicketStatistics;
  }>("/support/statistics");

  console.log("getSupportTicketStatistics response:", response);
  return response.data;
}

/**
 * Updates the status of an existing support ticket.
 */
export async function updateSupportTicketStatus(
  ticketId: string,
  status: SupportTicketStatus
) {
  const response = await apiFetch<{
    message: string;
    data: SupportTicketRecord;
  }>(`/support/${ticketId}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });

  console.log("updateSupportTicketStatus response:", response);
  return response.data;
}
