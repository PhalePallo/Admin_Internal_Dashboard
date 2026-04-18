import { getApplicationStats } from "./applicationModel.js";
import {
  getAllPayments,
  getAllPaymentActivities,
} from "./paymentModel.js";
import { getAllSchools } from "./schoolModel.js";
import { getAllBillingLearners, studentModel } from "./studentModel.js";
import {
  getAllSupportTicketEvents,
  getAllSupportTickets,
  getSupportTicketStatistics,
} from "./supportModel.js";
import { getAllUsersFromDb, getUserGrowthTrend } from "./userModel.js";

interface DashboardDependencyFailure {
  dependency: string;
  message: string;
  code?: string;
  hint?: string;
  details?: unknown;
}

interface DashboardAggregationError extends Error {
  status?: number;
  code?: string;
  details?: unknown;
}

const getErrorString = (value: unknown) => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value;
  }

  return undefined;
};

const normalizeDependencyFailure = (
  dependency: string,
  error: unknown
): DashboardDependencyFailure => {
  if (error instanceof Error) {
    const errorRecord = error as Error & {
      code?: string;
      hint?: string;
      details?: unknown;
    };

    return {
      dependency,
      message: error.message,
      code: getErrorString(errorRecord.code),
      hint: getErrorString(errorRecord.hint),
      details: errorRecord.details,
    };
  }

  if (typeof error === "object" && error !== null) {
    const errorRecord = error as Record<string, unknown>;

    return {
      dependency,
      message:
        getErrorString(errorRecord.message) ||
        `Unknown failure while loading ${dependency}`,
      code: getErrorString(errorRecord.code),
      hint: getErrorString(errorRecord.hint),
      details: errorRecord.details,
    };
  }

  return {
    dependency,
    message: `Unknown failure while loading ${dependency}`,
    details: error,
  };
};

const getSettledValue = <T,>(result: PromiseSettledResult<T>) => {
  if (result.status !== "fulfilled") {
    throw new Error("Attempted to read a rejected dashboard dependency.");
  }

  return result.value;
};

/**
 * Aggregates the live data required to render the management dashboard.
 */
export const getDashboardData = async () => {
  const dashboardDependencies = [
    { key: "users", load: () => getAllUsersFromDb() },
    { key: "userTrend", load: () => getUserGrowthTrend() },
    { key: "recentStudents", load: () => studentModel.getRecentStudents(8) },
    { key: "applicationStats", load: () => getApplicationStats() },
    { key: "schools", load: () => getAllSchools() },
    { key: "billingLearners", load: () => getAllBillingLearners() },
    { key: "payments", load: () => getAllPayments() },
    { key: "paymentActivities", load: () => getAllPaymentActivities() },
    { key: "supportTickets", load: () => getAllSupportTickets() },
    { key: "supportTicketStats", load: () => getSupportTicketStatistics() },
    { key: "supportTicketEvents", load: () => getAllSupportTicketEvents() },
  ] as const;

  const settledResults = await Promise.allSettled(
    dashboardDependencies.map((dependency) => dependency.load())
  );

  const failures = settledResults
    .map((result, index) =>
      result.status === "rejected"
        ? normalizeDependencyFailure(
            dashboardDependencies[index].key,
            result.reason
          )
        : null
    )
    .filter(
      (failure): failure is DashboardDependencyFailure => failure !== null
    );

  if (failures.length > 0) {
    const dependencyNames = failures.map((failure) => failure.dependency).join(", ");
    const error = new Error(
      `Dashboard data dependencies failed: ${dependencyNames}`
    ) as DashboardAggregationError;
    error.status = 503;
    error.code = "DASHBOARD_DEPENDENCY_FAILURE";
    error.details = {
      dependencies: failures,
    };
    throw error;
  }

  const users = getSettledValue(settledResults[0]) as Awaited<
    ReturnType<typeof getAllUsersFromDb>
  >;
  const userTrend = getSettledValue(settledResults[1]) as Awaited<
    ReturnType<typeof getUserGrowthTrend>
  >;
  const recentStudents = getSettledValue(settledResults[2]) as Awaited<
    ReturnType<typeof studentModel.getRecentStudents>
  >;
  const applicationStats = getSettledValue(settledResults[3]) as Awaited<
    ReturnType<typeof getApplicationStats>
  >;
  const schools = getSettledValue(settledResults[4]) as Awaited<
    ReturnType<typeof getAllSchools>
  >;
  const billingLearners = getSettledValue(settledResults[5]) as Awaited<
    ReturnType<typeof getAllBillingLearners>
  >;
  const payments = getSettledValue(settledResults[6]) as Awaited<
    ReturnType<typeof getAllPayments>
  >;
  const paymentActivities = getSettledValue(settledResults[7]) as Awaited<
    ReturnType<typeof getAllPaymentActivities>
  >;
  const supportTickets = getSettledValue(settledResults[8]) as Awaited<
    ReturnType<typeof getAllSupportTickets>
  >;
  const supportTicketStats = getSettledValue(settledResults[9]) as Awaited<
    ReturnType<typeof getSupportTicketStatistics>
  >;
  const supportTicketEvents = getSettledValue(settledResults[10]) as Awaited<
    ReturnType<typeof getAllSupportTicketEvents>
  >;

  return {
    users: {
      totalCount: users.length,
      trend: userTrend,
    },
    students: {
      recent: recentStudents,
      applicationStats,
    },
    schools,
    billingLearners,
    payments,
    paymentActivities,
    supportTickets,
    supportTicketStats,
    supportTicketEvents,
  };
};
