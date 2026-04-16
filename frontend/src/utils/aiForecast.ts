import type {
  AiPortfolioForecastContext,
  BillingLearnerRecord,
  PaymentRecord,
  SchoolRecord,
  SupportTicketStatistics,
  SupportTicketRecord,
} from "./api";
import type {
  CollectionActivityMetrics,
  OnboardingMetrics,
} from "./dashboardMetrics";

const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "short" });

const buildMonthlyIntakeSeries = (schools: SchoolRecord[], monthCount = 6) => {
  const now = new Date();
  const buckets = Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (monthCount - 1 - index),
      1
    );

    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: monthFormatter.format(date),
      count: 0,
    };
  });

  const countsByBucket = new Map(buckets.map((bucket) => [bucket.key, 0]));

  schools.forEach((school) => {
    const createdAt = new Date(school.created_at);

    if (Number.isNaN(createdAt.getTime())) {
      return;
    }

    const bucketKey = `${createdAt.getFullYear()}-${createdAt.getMonth()}`;
    const currentCount = countsByBucket.get(bucketKey);

    if (currentCount !== undefined) {
      countsByBucket.set(bucketKey, currentCount + 1);
    }
  });

  return buckets.map((bucket) => ({
    label: bucket.label,
    count: countsByBucket.get(bucket.key) || 0,
  }));
};

export const buildAiPortfolioForecastContext = ({
  schools,
  billingLearners,
  payments,
  supportTickets,
  supportTicketStats,
  onboardingMetrics,
  collectionActivity,
}: {
  schools: SchoolRecord[];
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
  supportTickets: SupportTicketRecord[];
  supportTicketStats: SupportTicketStatistics | null;
  onboardingMetrics: OnboardingMetrics;
  collectionActivity: CollectionActivityMetrics;
}): AiPortfolioForecastContext => {
  const totalSchools = schools.length;
  const activeSchools = schools.filter((school) => school.status === "active").length;
  const trialSchools = schools.filter((school) => school.status === "trial").length;
  const suspendedSchools = schools.filter(
    (school) => school.status === "suspended"
  ).length;
  const learnerLinkedSchools = new Set(
    billingLearners.map((learner) => learner.school_id)
  ).size;
  const overdueCount = payments.filter((payment) => payment.status === "overdue").length;

  return {
    totals: {
      schools: totalSchools,
      activeSchools,
      trialSchools,
      suspendedSchools,
      learnerLinkedSchools,
      billingLearners: billingLearners.length,
      paymentRecords: payments.length,
      supportTickets: supportTickets.length,
    },
    onboarding: {
      completedCount: onboardingMetrics.completedCount,
      completedTrend: onboardingMetrics.completedTrend,
      completedWindowCount: onboardingMetrics.completedWindowCount,
      pipelineCount: onboardingMetrics.pipelineCount,
      inProgressCount: onboardingMetrics.inProgressCount,
      stalledCount: onboardingMetrics.stalledCount,
    },
    collections: {
      todayTotal: collectionActivity.todayTotal,
      weekTotal: collectionActivity.weekTotal,
      monthTotal: collectionActivity.monthTotal,
      monthTrend: collectionActivity.monthTrend,
      successRate: collectionActivity.successRate,
      failureRate: collectionActivity.failureRate,
      successfulCount: collectionActivity.successfulCount,
      failedCount: collectionActivity.failedCount,
      pendingCount: collectionActivity.pendingCount,
      overdueCount,
    },
    support: {
      totalTickets: supportTicketStats?.total_tickets || supportTickets.length,
      openCount: supportTicketStats?.open_count || 0,
      pendingCount: supportTicketStats?.pending_count || 0,
      resolvedCount: supportTicketStats?.resolved_count || 0,
      closedCount: supportTicketStats?.closed_count || 0,
    },
    monthlyIntake: buildMonthlyIntakeSeries(schools),
  };
};
