import { clearAuthSession, getStoredToken } from "./auth";

const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();
export const API_BASE_URL =
  configuredApiBaseUrl && configuredApiBaseUrl.length > 0
    ? configuredApiBaseUrl.replace(/\/$/, "")
    : "/api";
const API_DEBUG_ENABLED = import.meta.env.VITE_ENABLE_API_DEBUG === "true";

type ApiLogLevel = "debug" | "warn" | "error";

const createClientRequestId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const logApiEvent = (
  level: ApiLogLevel,
  event: string,
  context: Record<string, unknown>
) => {
  if (level === "debug" && !API_DEBUG_ENABLED) {
    return;
  }

  const payload = {
    scope: "api",
    event,
    timestamp: new Date().toISOString(),
    ...Object.fromEntries(
      Object.entries(context).filter(([, value]) => value !== undefined)
    ),
  };

  if (level === "error") {
    console.error(payload);
    return;
  }

  if (level === "warn") {
    console.warn(payload);
    return;
  }

  console.debug(payload);
};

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
      grade_applied_for?: string | null;
      created_at?: string | null;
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

export interface AiPortfolioForecastContext {
  totals: {
    schools: number;
    activeSchools: number;
    trialSchools: number;
    suspendedSchools: number;
    learnerLinkedSchools: number;
    billingLearners: number;
    paymentRecords: number;
    supportTickets: number;
  };
  onboarding: {
    completedCount: number;
    completedTrend: number;
    completedWindowCount: number;
    pipelineCount: number;
    inProgressCount: number;
    stalledCount: number;
  };
  collections: {
    todayTotal: number;
    weekTotal: number;
    monthTotal: number;
    monthTrend: number;
    successRate: number;
    failureRate: number;
    successfulCount: number;
    failedCount: number;
    pendingCount: number;
    overdueCount: number;
  };
  support: {
    totalTickets: number;
    openCount: number;
    pendingCount: number;
    resolvedCount: number;
    closedCount: number;
  };
  monthlyIntake: Array<{
    label: string;
    count: number;
  }>;
}

export interface AiForecastItem {
  title: string;
  current: string;
  forecast: string;
  change: string;
  confidence: "low" | "medium" | "high";
  basis: string;
  trend: "up" | "down" | "flat";
}

export interface AiDecisionItem {
  title: string;
  urgency: "low" | "medium" | "high";
  owner: string;
  action: string;
  rationale: string;
  expectedImpact: string;
}

export interface AiPortfolioForecastResponse {
  generatedAt: string;
  source: {
    mode: "heuristic" | "ai";
    providerConfigured: boolean;
    model: string | null;
    message: string;
  };
  outlook: {
    label: "Positive" | "Watch" | "Critical";
    summary: string;
    forecastWindow: string;
    confidence: "low" | "medium" | "high";
  };
  narrative: string;
  forecasts: AiForecastItem[];
  decisions: AiDecisionItem[];
}

export class ApiError extends Error {
  status: number;
  retryAfter?: number;
  details?: unknown;
  requestId?: string;
  clientRequestId?: string;

  constructor(
    message: string,
    options?: {
      status?: number;
      retryAfter?: number;
      details?: unknown;
      requestId?: string;
      clientRequestId?: string;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status ?? 500;
    this.retryAfter = options?.retryAfter;
    this.details = options?.details;
    this.requestId = options?.requestId;
    this.clientRequestId = options?.clientRequestId;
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
  const clientRequestId = createClientRequestId();
  const startedAt = Date.now();

  headers.set("Content-Type", "application/json");
  headers.set("X-Client-Request-Id", clientRequestId);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const url = `${API_BASE_URL}${endpoint}`;
  const method = options?.method || "GET";

  logApiEvent("debug", "request.started", {
    endpoint,
    method,
    url,
    hasToken: !!token,
    clientRequestId,
  });

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response
      .json()
      .catch(() => ({ error: `API Error: ${response.status}` }));
    const requestId =
      response.headers.get("X-Request-Id") ||
      (typeof data?.requestId === "string" ? data.requestId : undefined);
    const durationMs = Date.now() - startedAt;

    if (response.status === 401 && !isPublicAuthRequest) {
      logApiEvent("warn", "request.unauthorized", {
        endpoint,
        method,
        status: response.status,
        durationMs,
        requestId,
        clientRequestId,
      });

      await clearAuthSession();
      window.location.href = "/login";
      throw new ApiError("Your session has expired. Please login again.", {
        status: 401,
        details: data.details,
        requestId,
        clientRequestId,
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
      throw new ApiError(errorMsg, {
        status: response.status,
        retryAfter: Number.isFinite(retryAfterValue)
          ? retryAfterValue
          : undefined,
        details: data.details,
        requestId,
        clientRequestId,
      });
    }

    logApiEvent("debug", "request.completed", {
      endpoint,
      method,
      status: response.status,
      durationMs,
      requestId,
      clientRequestId,
    });

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 0 || error.status >= 500) {
        logApiEvent("error", "request.failed", {
          endpoint,
          method,
          status: error.status,
          durationMs: Date.now() - startedAt,
          requestId: error.requestId,
          clientRequestId: error.clientRequestId,
          message: error.message,
        });
      } else {
        logApiEvent("debug", "request.failed", {
          endpoint,
          method,
          status: error.status,
          durationMs: Date.now() - startedAt,
          requestId: error.requestId,
          clientRequestId: error.clientRequestId,
          message: error.message,
        });
      }

      throw error;
    }
    if (error instanceof TypeError && error.message === "Failed to fetch") {
      logApiEvent("error", "request.network_error", {
        endpoint,
        method,
        durationMs: Date.now() - startedAt,
        clientRequestId,
        message: error.message,
      });

      throw new ApiError(
        "Unable to reach the server. Check that the backend is running and that this app origin is allowed.",
        { status: 0, clientRequestId }
      );
    }

    logApiEvent("error", "request.unexpected_error", {
      endpoint,
      method,
      durationMs: Date.now() - startedAt,
      clientRequestId,
      message: error instanceof Error ? error.message : "Unexpected API error",
    });

    throw new ApiError(
      error instanceof Error ? error.message : "Unexpected API error",
      { status: 500, clientRequestId }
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
  return apiFetch<{
    message: string;
    count: number;
    data: Array<{
      email: string;
      role: "admin" | "sales" | "ops";
      status: "active" | "inactive";
      created_at: string;
    }>;
  }>("/users");
}

/**
 * Fetches pending internal user invitations.
 */
export async function getPendingInvitations() {
  return apiFetch<{
    message: string;
    count: number;
    data: PendingInvitationRecord[];
  }>("/users/invitations");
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
  return apiFetch<{
    message: string;
    count: number;
    data: SchoolRecord[];
  }>("/schools");
}

/**
 * Fetches all billing learners linked to desktop school billing.
 */
export async function getAllBillingLearners() {
  return apiFetch<{
    message: string;
    count: number;
    data: BillingLearnerRecord[];
  }>("/students/billing/learners");
}

/**
 * Fetches the aggregated live dashboard payload.
 */
export async function getDashboardData() {
  const response = await apiFetch<{
    message: string;
    data: DashboardDataResponse;
  }>("/dashboard");

  return response.data;
}

/**
 * Generates AI-assisted forecast and decision-support insights for the current
 * dashboard behavior context.
 */
export async function getAiPortfolioForecast(
  context: AiPortfolioForecastContext
) {
  const response = await apiFetch<{
    message: string;
    data: AiPortfolioForecastResponse;
  }>("/ai/portfolio-forecast", {
    method: "POST",
    body: JSON.stringify({ context }),
  });

  return response.data;
}

/**
 * Payment endpoints backed by the desktop database.
 */

/**
 * Fetches all payment records.
 */
export async function getAllPayments() {
  return apiFetch<{
    message: string;
    count: number;
    data: PaymentRecord[];
  }>("/payments");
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
      grade_applied_for?: string | null;
      created_at?: string | null;
    }>;
  }>("/students/recent");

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

  return response.data;
}

/**
 * Support endpoints backed by the desktop database.
 */

/**
 * Fetches all support tickets.
 */
export async function getAllSupportTickets() {
  return apiFetch<{
    message: string;
    count: number;
    data: SupportTicketRecord[];
  }>("/support");
}

/**
 * Fetches support ticket statistics.
 */
export async function getSupportTicketStatistics() {
  const response = await apiFetch<{
    message: string;
    data: SupportTicketStatistics;
  }>("/support/statistics");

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

  return response.data;
}
