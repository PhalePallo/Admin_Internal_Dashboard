import { supabaseDesktop } from "../utils/dbDesktop.js";
import {
  hasDirectorySupabaseConfig,
  supabaseDirectory,
} from "../utils/dbDirectory.js";
import { School, SchoolStats } from "../types/school.js";

type RawSchoolRow = Record<string, unknown>;
type RawBillingLearnerRow = Record<string, unknown>;
type RawPaymentRow = Record<string, unknown>;
type RawDebitOrderRow = Record<string, unknown>;
type AggregatedSchoolStats = {
  studentCount: number;
  paymentCount: number;
  activeDebitOrders: number;
};
type SupabaseErrorShape = {
  code?: string;
  hint?: string;
  message?: string;
  details?: unknown;
};

const DIRECTORY_SCHOOL_TABLES = ["Schools", "schools"] as const;
const LEGACY_SCHOOL_TABLES = ["schools", "Schools"] as const;
const MISSING_TABLE_ERROR_CODE = "PGRST205";
const SCHOOL_PAGE_SIZE = 1000;

const isStatus = (value: string): value is School["status"] =>
  value === "trial" || value === "active" || value === "suspended";

const getString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return null;
};

const getNumber = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim().length > 0) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
};

const normalizeKey = (value: unknown) => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim().toLowerCase();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value).trim().toLowerCase();
  }

  return null;
};

const buildSchoolCode = (name: string, id: string) => {
  const compactName = name
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .map((part) => part.slice(0, 3).toUpperCase())
    .join("-");

  return compactName.length > 0 ? compactName : `SCH-${id}`;
};

const normalizeSchool = (row: RawSchoolRow): School => {
  const id = String(
    getString(row.id, row.school_id, row.schoolId) ??
      getNumber(row.id, row.school_id, row.schoolId) ??
      ""
  );
  const name =
    getString(row.name, row.schoolName, row.school_name) || "Unnamed school";
  const code =
    getString(row.code, row.schoolCode, row.school_code) ||
    buildSchoolCode(name, id);
  const statusCandidate = getString(row.status, row.schoolStatus, row.school_status);
  const status = statusCandidate && isStatus(statusCandidate) ? statusCandidate : "active";
  const createdAt =
    getString(row.created_at, row.createdAt, row.updated_at, row.updatedAt) ||
    new Date(0).toISOString();
  const updatedAt =
    getString(row.updated_at, row.updatedAt, row.created_at, row.createdAt) ||
    createdAt;

  return {
    id,
    name,
    code,
    trial_days: getNumber(row.trial_days, row.trialDays) || 0,
    trial_starts_at:
      getString(row.trial_starts_at, row.trialStartsAt) || null,
    trial_ends_at: getString(row.trial_ends_at, row.trialEndsAt) || null,
    status,
    created_at: createdAt,
    updated_at: updatedAt,
    auth_user_id:
      getString(row.auth_user_id, row.authUserId, row.admin_user_id) || null,
    admin_name: getString(row.admin_name, row.adminName),
    admin_email: getString(row.admin_email, row.adminEmail),
  };
};

const sortSchools = (schools: School[]) =>
  [...schools].sort(
    (left, right) =>
      new Date(right.updated_at || right.created_at).getTime() -
      new Date(left.updated_at || left.created_at).getTime()
  );

const fetchAllSchoolRowsFromTable = async (
  tableName: string
): Promise<RawSchoolRow[]> => {
  const client = supabaseDirectory ?? supabaseDesktop;
  const rows: RawSchoolRow[] = [];
  let from = 0;

  while (true) {
    const to = from + SCHOOL_PAGE_SIZE - 1;
    const { data, error } = await client.from(tableName).select("*").range(from, to);

    if (error) {
      throw error;
    }

    const page = (data as RawSchoolRow[]) || [];
    rows.push(...page);

    if (page.length < SCHOOL_PAGE_SIZE) {
      return rows;
    }

    from += SCHOOL_PAGE_SIZE;
  }
};

const fetchRawSchools = async (): Promise<RawSchoolRow[]> => {
  const candidateTables = hasDirectorySupabaseConfig
    ? DIRECTORY_SCHOOL_TABLES
    : LEGACY_SCHOOL_TABLES;
  let lastError: unknown = null;

  for (const tableName of candidateTables) {
    try {
      return await fetchAllSchoolRowsFromTable(tableName);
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

const getNormalizedSchools = async (): Promise<School[]> => {
  const rawSchools = await fetchRawSchools();
  return sortSchools(rawSchools.map(normalizeSchool));
};

const createEmptyAggregatedStats = (): AggregatedSchoolStats => ({
  studentCount: 0,
  paymentCount: 0,
  activeDebitOrders: 0,
});

const getOrCreateAggregatedStats = (
  statsBySchool: Map<string, AggregatedSchoolStats>,
  schoolId: string
) => {
  const existing = statsBySchool.get(schoolId);

  if (existing) {
    return existing;
  }

  const created = createEmptyAggregatedStats();
  statsBySchool.set(schoolId, created);
  return created;
};

const getAggregatedSchoolStats = async () => {
  const [billingLearnersResult, paymentsResult, debitOrdersResult] =
    await Promise.all([
      supabaseDesktop.from("billing_learners").select("*"),
      supabaseDesktop.from("payments").select("*"),
      supabaseDesktop.from("debit_orders").select("*"),
    ]);

  if (billingLearnersResult.error) {
    throw billingLearnersResult.error;
  }

  if (paymentsResult.error) {
    throw paymentsResult.error;
  }

  if (debitOrdersResult.error) {
    throw debitOrdersResult.error;
  }

  const billingLearners =
    (billingLearnersResult.data as RawBillingLearnerRow[] | null) || [];
  const payments = (paymentsResult.data as RawPaymentRow[] | null) || [];
  const debitOrders =
    (debitOrdersResult.data as RawDebitOrderRow[] | null) || [];

  const statsBySchool = new Map<string, AggregatedSchoolStats>();
  const guardianSchoolIds = new Map<string, Set<string>>();
  const paymentIdsBySchool = new Map<string, Set<string>>();

  billingLearners.forEach((learner) => {
    const schoolId = getString(learner.school_id, learner.schoolId);
    if (!schoolId) {
      return;
    }

    getOrCreateAggregatedStats(statsBySchool, schoolId).studentCount += 1;

    const guardianKey = normalizeKey(learner.guardian_id ?? learner.guardianId);
    if (!guardianKey) {
      return;
    }

    const existingSchoolIds = guardianSchoolIds.get(guardianKey) || new Set<string>();
    existingSchoolIds.add(schoolId);
    guardianSchoolIds.set(guardianKey, existingSchoolIds);
  });

  payments.forEach((payment, index) => {
    const directSchoolId = getString(payment.school_id, payment.schoolId);
    const parentKey = normalizeKey(payment.parent_id ?? payment.parentId);
    const paymentKey =
      getString(payment.id) ??
      (getNumber(payment.id) !== null ? String(getNumber(payment.id)) : null) ??
      `payment-${index}`;

    const linkedSchoolIds = new Set<string>();

    if (directSchoolId) {
      linkedSchoolIds.add(directSchoolId);
    }

    if (parentKey) {
      const guardianLinkedSchoolIds = guardianSchoolIds.get(parentKey);
      guardianLinkedSchoolIds?.forEach((schoolId) => linkedSchoolIds.add(schoolId));
    }

    linkedSchoolIds.forEach((schoolId) => {
      getOrCreateAggregatedStats(statsBySchool, schoolId);

      const existingPaymentIds = paymentIdsBySchool.get(schoolId) || new Set<string>();
      existingPaymentIds.add(paymentKey);
      paymentIdsBySchool.set(schoolId, existingPaymentIds);
    });
  });

  paymentIdsBySchool.forEach((paymentIds, schoolId) => {
    getOrCreateAggregatedStats(statsBySchool, schoolId).paymentCount = paymentIds.size;
  });

  debitOrders.forEach((debitOrder) => {
    const schoolId = getString(debitOrder.school_id, debitOrder.schoolId);
    if (!schoolId) {
      return;
    }

    if (normalizeKey(debitOrder.status) !== "active") {
      return;
    }

    getOrCreateAggregatedStats(statsBySchool, schoolId).activeDebitOrders += 1;
  });

  return statsBySchool;
};

/**
 * Get all schools
 */
export const getAllSchools = async (): Promise<School[]> => {
  try {
    return await getNormalizedSchools();
  } catch (error) {
    console.error("Error fetching schools:", error);
    throw error;
  }
};

/**
 * Get school by ID
 */
export const getSchoolById = async (
  schoolId: string
): Promise<School | null> => {
  try {
    const schools = await getNormalizedSchools();
    return schools.find((school) => school.id === schoolId) || null;
  } catch (error) {
    console.error(`Error fetching school ${schoolId}:`, error);
    throw error;
  }
};

/**
 * Get school by code
 */
export const getSchoolByCode = async (code: string): Promise<School | null> => {
  try {
    const schools = await getNormalizedSchools();
    const normalizedCode = code.trim().toLowerCase();

    return (
      schools.find((school) => school.code.trim().toLowerCase() === normalizedCode) ||
      null
    );
  } catch (error) {
    console.error(`Error fetching school with code ${code}:`, error);
    throw error;
  }
};

/**
 * Get schools by status
 */
export const getSchoolsByStatus = async (
  status: "trial" | "active" | "suspended"
): Promise<School[]> => {
  try {
    const schools = await getNormalizedSchools();
    return schools.filter((school) => school.status === status);
  } catch (error) {
    console.error(`Error fetching schools with status ${status}:`, error);
    throw error;
  }
};

/**
 * Get trial schools
 */
export const getTrialSchools = async (): Promise<School[]> => {
  try {
    const schools = await getNormalizedSchools();
    return schools
      .filter((school) => school.status === "trial")
      .sort(
        (left, right) =>
          new Date(left.trial_ends_at || left.updated_at).getTime() -
          new Date(right.trial_ends_at || right.updated_at).getTime()
      );
  } catch (error) {
    console.error("Error fetching trial schools:", error);
    throw error;
  }
};

/**
 * Get school with statistics
 */
export const getSchoolWithStats = async (
  schoolId: string
): Promise<SchoolStats | null> => {
  try {
    const schools = await getNormalizedSchools();
    const school = schools.find((candidate) => candidate.id === schoolId) || null;
    if (!school) return null;

    const aggregatedStats = await getAggregatedSchoolStats();
    const schoolStats = aggregatedStats.get(schoolId);

    return {
      ...school,
      student_count: schoolStats?.studentCount || 0,
      payment_count: schoolStats?.paymentCount || 0,
      active_debit_orders: schoolStats?.activeDebitOrders || 0,
    };
  } catch (error) {
    console.error(`Error fetching school stats for ${schoolId}:`, error);
    throw error;
  }
};

/**
 * Get all schools with statistics
 */
export const getAllSchoolsWithStats = async (): Promise<SchoolStats[]> => {
  try {
    const schools = await getNormalizedSchools();
    const aggregatedStats = await getAggregatedSchoolStats();

    return schools.map((school) => {
      const schoolStats = aggregatedStats.get(school.id);

      return {
        ...school,
        student_count: schoolStats?.studentCount || 0,
        payment_count: schoolStats?.paymentCount || 0,
        active_debit_orders: schoolStats?.activeDebitOrders || 0,
      };
    });
  } catch (error) {
    console.error("Error fetching schools with stats:", error);
    throw error;
  }
};

/**
 * Get school growth trend (current vs previous month)
 */
export const getSchoolGrowthTrend = async (): Promise<{
  currentCount: number;
  previousCount: number;
  percentageChange: number;
}> => {
  try {
    const schools = await getAllSchools();
    const schoolsWithTimestamps = schools.filter(
      (school) => school.created_at !== new Date(0).toISOString()
    );
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1
    );
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 1);

    const currentCount = schoolsWithTimestamps.filter(
      (school) => new Date(school.created_at) >= currentMonthStart
    ).length;
    const previousCount = schoolsWithTimestamps.filter((school) => {
      const createdAt = new Date(school.created_at);
      return createdAt >= previousMonthStart && createdAt < previousMonthEnd;
    }).length;

    const percentageChange =
      previousCount > 0
        ? ((currentCount - previousCount) / previousCount) * 100
        : currentCount > 0
        ? 100
        : 0;

    return {
      currentCount,
      previousCount,
      percentageChange: parseFloat(percentageChange.toFixed(1)),
    };
  } catch (error) {
    console.error("Error calculating school growth trend:", error);
    throw error;
  }
};
