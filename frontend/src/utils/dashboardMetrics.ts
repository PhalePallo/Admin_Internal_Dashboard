import type {
  BillingLearnerRecord,
  PaymentActivityRecord,
  PaymentRecord,
  SchoolRecord,
  SupportTicketEventRecord,
  SupportTicketRecord,
  SupportTicketStatistics,
} from "./api";

export type ProductModule =
  | "Payments"
  | "Admin tools"
  | "Infrastructure"
  | "Legacy bridge";

const currencyFormatter = new Intl.NumberFormat("en-ZA", {
  maximumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-ZA", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("en-ZA", {
  month: "short",
  day: "numeric",
});

const moduleStyles: Record<
  ProductModule,
  { badgeClass: string; barClass: string; description: string }
> = {
  Payments: {
    badgeClass: "bg-emerald-50 text-emerald-700",
    barClass: "bg-emerald-500",
    description: "Inferred from collections and payment activity recorded in Supabase",
  },
  "Admin tools": {
    badgeClass: "bg-blue-50 text-blue-700",
    barClass: "bg-blue-500",
    description: "Inferred from school admin support activity around users, roles, and settings",
  },
  Infrastructure: {
    badgeClass: "bg-amber-50 text-amber-700",
    barClass: "bg-amber-500",
    description: "Inferred from support events related to devices, sync, and integrations",
  },
  "Legacy bridge": {
    badgeClass: "bg-violet-50 text-violet-700",
    barClass: "bg-violet-500",
    description: "Inferred from migration and bridge workflows referenced in support activity",
  },
};

const moduleOrder: ProductModule[] = [
  "Payments",
  "Admin tools",
  "Infrastructure",
  "Legacy bridge",
];

type PaymentHealthStatus = "successful" | "pending" | "failed";

export const SCHOOL_PIPELINE_STALE_DAYS = 14;
const KPI_TREND_WINDOW_DAYS = 30;

export interface DerivedOnboardingRecord {
  id: string;
  name: string;
  onboardingStarted: boolean;
  onboardingCompleted: boolean;
  startedAt: string | null;
  completedAt: string | null;
  lastActivityAt: string | null;
  status: SchoolRecord["status"];
}

export interface OnboardingMetrics {
  completedCount: number;
  completedTrend: number;
  completedWindowCount: number;
  pipelineCount: number;
  inProgressCount: number;
  stalledCount: number;
  notStartedCount: number;
  completedSchools: DerivedOnboardingRecord[];
  pipelineSchools: DerivedOnboardingRecord[];
  stalledSchools: DerivedOnboardingRecord[];
  notStartedSchools: DerivedOnboardingRecord[];
}

export interface CollectionSummary {
  label: string;
  value: string;
  note: string;
}

export interface RecentTransaction {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  status: PaymentHealthStatus;
  timestamp: string;
}

export interface CollectionActivityMetrics {
  todayTotal: number;
  weekTotal: number;
  monthTotal: number;
  todayTotalLabel: string;
  weekTotalLabel: string;
  monthTotalLabel: string;
  monthTrend: number;
  successRate: number;
  failureRate: number;
  successfulCount: number;
  failedCount: number;
  pendingCount: number;
  summaries: CollectionSummary[];
  recentTransactions: RecentTransaction[];
}

export interface ProductAdoptionModuleSummary {
  module: ProductModule;
  schoolCount: number;
  adoptionRate: number;
  badgeClass: string;
  barClass: string;
  description: string;
}

export interface ProductAdoptionMetrics {
  activeSchoolsCount: number;
  totalSchoolsCount: number;
  modules: ProductAdoptionModuleSummary[];
}

export type DashboardSeverity = "low" | "medium" | "high";
export type DashboardNavTarget =
  | "overview"
  | "schools"
  | "task-management"
  | "support"
  | "finance"
  | "settings";

export interface CustomerSatisfactionMetrics {
  resolutionRate: number;
  totalTickets: number;
  openCount: number;
  pendingCount: number;
  resolvedCount: number;
  closedCount: number;
  npsLabel: string;
  feedbackSummary: string;
  oldestOpenLabel: string;
  recentActivityLabel: string;
}

export interface DashboardAlert {
  id: string;
  severity: DashboardSeverity;
  title: string;
  description: string;
  timestamp: string;
  targetNav: DashboardNavTarget;
}

export interface AttentionItem {
  id: string;
  severity: DashboardSeverity;
  title: string;
  description: string;
  ctaLabel: string;
  targetNav: DashboardNavTarget;
  priorityScore: number;
}

export interface HeaderNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  badgeLabel: string;
  badgeClass: string;
  targetNav: DashboardNavTarget;
}

const getRelativeDate = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

const normalize = (value: string | null | undefined) =>
  (value || "").trim().toLowerCase();

const unique = <T,>(values: T[]) => Array.from(new Set(values));

const formatTimestamp = (value: string | null | undefined) =>
  value ? dateTimeFormatter.format(new Date(value)) : "Just now";

const formatShortDate = (value: string | null | undefined) =>
  value ? dateFormatter.format(new Date(value)) : "No date";

const getLatestTimestamp = (values: Array<string | null | undefined>) =>
  values
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0];

const pluralize = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

const getSeverityWeight = (severity: DashboardSeverity) => {
  switch (severity) {
    case "high":
      return 3;
    case "medium":
      return 2;
    default:
      return 1;
  }
};

const calculateTrendPercentage = (currentCount: number, previousCount: number) => {
  if (previousCount === 0) {
    return currentCount > 0 ? 100 : 0;
  }

  return Math.round(((currentCount - previousCount) / previousCount) * 100);
};

const getActivityDate = (payment: PaymentRecord) =>
  new Date(payment.last_payment_date || payment.updated_at || payment.created_at);

const getDisplayAmount = (payment: PaymentRecord) =>
  payment.amount_paid > 0 ? payment.amount_paid : payment.amount_due;

const getHealthStatus = (payment: PaymentRecord): PaymentHealthStatus => {
  if (payment.status === "up_to_date") {
    return "successful";
  }

  if (payment.status === "overdue") {
    return "failed";
  }

  return "pending";
};

const getGuardianSchoolIds = (billingLearners: BillingLearnerRecord[]) => {
  const guardianSchoolIds = new Map<string, Set<string>>();

  billingLearners.forEach((learner) => {
    if (!learner.guardian_id) {
      return;
    }

    const guardianId = normalize(learner.guardian_id);
    const existing = guardianSchoolIds.get(guardianId) || new Set<string>();
    existing.add(learner.school_id);
    guardianSchoolIds.set(guardianId, existing);
  });

  return guardianSchoolIds;
};

const getSchoolPayments = ({
  billingLearners,
  payments,
}: {
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
}) => {
  const guardianSchoolIds = getGuardianSchoolIds(billingLearners);
  const schoolPayments = new Map<string, PaymentRecord[]>();

  payments.forEach((payment) => {
    if (payment.parent_id === null || payment.parent_id === undefined) {
      return;
    }

    const schoolIds = guardianSchoolIds.get(normalize(String(payment.parent_id)));
    if (!schoolIds) {
      return;
    }

    schoolIds.forEach((schoolId) => {
      const existing = schoolPayments.get(schoolId) || [];
      existing.push(payment);
      schoolPayments.set(schoolId, existing);
    });
  });

  return schoolPayments;
};

const getSchoolPaymentActivities = ({
  billingLearners,
  payments,
  paymentActivities,
}: {
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
  paymentActivities: PaymentActivityRecord[];
}) => {
  const schoolPayments = getSchoolPayments({ billingLearners, payments });
  const paymentActivitiesByPaymentId = new Map<number, PaymentActivityRecord[]>();

  paymentActivities.forEach((activity) => {
    const existing = paymentActivitiesByPaymentId.get(activity.payment_id) || [];
    existing.push(activity);
    paymentActivitiesByPaymentId.set(activity.payment_id, existing);
  });

  const schoolActivities = new Map<string, PaymentActivityRecord[]>();
  schoolPayments.forEach((schoolLinkedPayments, schoolId) => {
    const activities = schoolLinkedPayments.flatMap(
      (payment) => paymentActivitiesByPaymentId.get(payment.id) || []
    );
    schoolActivities.set(schoolId, activities);
  });

  return schoolActivities;
};

const getSchoolSupportTickets = ({
  schools,
  supportTickets,
}: {
  schools: SchoolRecord[];
  supportTickets: SupportTicketRecord[];
}) => {
  const schoolByAuthUser = new Map<string, string>();
  schools.forEach((school) => {
    if (school.auth_user_id) {
      schoolByAuthUser.set(school.auth_user_id, school.id);
    }
  });

  const schoolSupportTickets = new Map<string, SupportTicketRecord[]>();
  supportTickets.forEach((ticket) => {
    const schoolId = schoolByAuthUser.get(ticket.created_by);
    if (!schoolId) {
      return;
    }

    const existing = schoolSupportTickets.get(schoolId) || [];
    existing.push(ticket);
    schoolSupportTickets.set(schoolId, existing);
  });

  return schoolSupportTickets;
};

const classifySupportModule = (content: string): ProductModule | null => {
  const value = normalize(content);

  if (!value) {
    return null;
  }

  if (
    /(payment|billing|invoice|debit|collection|reconcil)/.test(value)
  ) {
    return "Payments";
  }

  if (
    /(admin|role|permission|user|staff|report|setting)/.test(value)
  ) {
    return "Admin tools";
  }

  if (
    /(device|integration|network|sync|infrastructure|provision|environment)/.test(
      value
    )
  ) {
    return "Infrastructure";
  }

  if (/(legacy|bridge|migration|import)/.test(value)) {
    return "Legacy bridge";
  }

  return null;
};

export const formatCurrency = (amount: number) =>
  `R${currencyFormatter.format(amount)}`;

export const getEmptyCollectionActivityMetrics = (): CollectionActivityMetrics => ({
  todayTotal: 0,
  weekTotal: 0,
  monthTotal: 0,
  todayTotalLabel: formatCurrency(0),
  weekTotalLabel: formatCurrency(0),
  monthTotalLabel: formatCurrency(0),
  monthTrend: 0,
  successRate: 0,
  failureRate: 0,
  successfulCount: 0,
  failedCount: 0,
  pendingCount: 0,
  summaries: [
    { label: "Today", value: formatCurrency(0), note: "0 successful" },
    { label: "Last 7 days", value: formatCurrency(0), note: "0 successful" },
    { label: "This month", value: formatCurrency(0), note: "0 successful" },
  ],
  recentTransactions: [],
});

export const buildOnboardingMetrics = (
  schools: SchoolRecord[]
): OnboardingMetrics => {
  if (schools.length === 0) {
    return {
      completedCount: 0,
      completedTrend: 0,
      completedWindowCount: 0,
      pipelineCount: 0,
      inProgressCount: 0,
      stalledCount: 0,
      notStartedCount: 0,
      completedSchools: [],
      pipelineSchools: [],
      stalledSchools: [],
      notStartedSchools: [],
    };
  }

  const currentPeriodStart = getRelativeDate(KPI_TREND_WINDOW_DAYS);
  const previousPeriodStart = getRelativeDate(KPI_TREND_WINDOW_DAYS * 2);

  const records = schools.map<DerivedOnboardingRecord>((school) => {
    const startedAt = school.trial_starts_at || school.created_at;
    const completed = school.status !== "trial";
    const completedAt = completed ? school.updated_at || school.created_at : null;
    const lastActivityAt = school.updated_at || school.trial_starts_at || school.created_at;

    return {
      id: school.id,
      name: school.name,
      onboardingStarted: true,
      onboardingCompleted: completed,
      startedAt,
      completedAt,
      lastActivityAt,
      status: school.status,
    };
  });

  const completedSchools = records.filter((school) => school.onboardingCompleted);
  const pipelineSchools = records.filter((school) => !school.onboardingCompleted);
  const stalledSchools = pipelineSchools.filter((school) => {
    if (!school.lastActivityAt) {
      return true;
    }

    return new Date(school.lastActivityAt) < getRelativeDate(SCHOOL_PIPELINE_STALE_DAYS);
  });

  const currentCompletedCount = completedSchools.filter((school) => {
    if (!school.completedAt) {
      return false;
    }

    const completedAt = new Date(school.completedAt);
    return completedAt >= currentPeriodStart;
  }).length;

  const previousCompletedCount = completedSchools.filter((school) => {
    if (!school.completedAt) {
      return false;
    }

    const completedAt = new Date(school.completedAt);
    return completedAt >= previousPeriodStart && completedAt < currentPeriodStart;
  }).length;

  return {
    completedCount: completedSchools.length,
    completedTrend: calculateTrendPercentage(
      currentCompletedCount,
      previousCompletedCount
    ),
    completedWindowCount: currentCompletedCount,
    pipelineCount: pipelineSchools.length,
    inProgressCount: Math.max(pipelineSchools.length - stalledSchools.length, 0),
    stalledCount: stalledSchools.length,
    notStartedCount: 0,
    completedSchools,
    pipelineSchools,
    stalledSchools,
    notStartedSchools: [],
  };
};

export const buildHeaderNotifications = (
  tickets: SupportTicketRecord[]
): HeaderNotification[] =>
  [...tickets]
    .sort(
      (left, right) =>
        new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime()
    )
    .slice(0, 6)
    .map((ticket) => ({
      id: ticket.id,
      title: ticket.subject,
      description: `${ticket.category} • ${ticket.ticket_code || `#${ticket.seq}`}`,
      timestamp: formatTimestamp(ticket.updated_at),
      badgeLabel: ticket.status,
      badgeClass:
        ticket.status === "Open"
          ? "bg-rose-50 text-rose-700"
          : ticket.status === "Pending"
          ? "bg-amber-50 text-amber-700"
          : ticket.status === "Resolved"
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-700",
      targetNav: "support",
    }));

export const buildCollectionActivityMetrics = (
  payments: PaymentRecord[]
): CollectionActivityMetrics => {
  if (payments.length === 0) {
    return getEmptyCollectionActivityMetrics();
  }

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const startOfRollingWeek = new Date(now);
  startOfRollingWeek.setHours(0, 0, 0, 0);
  startOfRollingWeek.setDate(startOfRollingWeek.getDate() - 6);

  const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfPreviousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const successfulPayments = payments.filter(
    (payment) => getHealthStatus(payment) === "successful" && payment.amount_paid > 0
  );

  const getTotalSince = (start: Date, end?: Date) =>
    successfulPayments
      .filter((payment) => {
        const activityDate = getActivityDate(payment);
        return activityDate >= start && (!end || activityDate < end);
      })
      .reduce((sum, payment) => sum + payment.amount_paid, 0);

  const todayTotal = getTotalSince(startOfToday);
  const weekTotal = getTotalSince(startOfRollingWeek);
  const monthTotal = getTotalSince(startOfCurrentMonth);
  const previousMonthTotal = getTotalSince(startOfPreviousMonth, startOfCurrentMonth);

  const successfulCount = payments.filter(
    (payment) => getHealthStatus(payment) === "successful"
  ).length;
  const failedCount = payments.filter(
    (payment) => getHealthStatus(payment) === "failed"
  ).length;
  const pendingCount = payments.filter(
    (payment) => getHealthStatus(payment) === "pending"
  ).length;

  const evaluatedCount = successfulCount + failedCount;
  const successRate =
    evaluatedCount > 0 ? Math.round((successfulCount / evaluatedCount) * 100) : 0;
  const failureRate =
    evaluatedCount > 0 ? Math.round((failedCount / evaluatedCount) * 100) : 0;

  const monthTrend =
    previousMonthTotal > 0
      ? Math.round(((monthTotal - previousMonthTotal) / previousMonthTotal) * 100)
      : monthTotal > 0
      ? 100
      : 0;

  return {
    todayTotal,
    weekTotal,
    monthTotal,
    todayTotalLabel: formatCurrency(todayTotal),
    weekTotalLabel: formatCurrency(weekTotal),
    monthTotalLabel: formatCurrency(monthTotal),
    monthTrend,
    successRate,
    failureRate,
    successfulCount,
    failedCount,
    pendingCount,
    summaries: [
      {
        label: "Today",
        value: formatCurrency(todayTotal),
        note: `${
          successfulPayments.filter((payment) => getActivityDate(payment) >= startOfToday)
            .length
        } successful`,
      },
      {
        label: "Last 7 days",
        value: formatCurrency(weekTotal),
        note: `${
          successfulPayments.filter(
            (payment) => getActivityDate(payment) >= startOfRollingWeek
          ).length
        } successful`,
      },
      {
        label: "This month",
        value: formatCurrency(monthTotal),
        note: `${
          successfulPayments.filter(
            (payment) => getActivityDate(payment) >= startOfCurrentMonth
          ).length
        } successful`,
      },
    ],
    recentTransactions: [...payments]
      .sort(
        (left, right) =>
          getActivityDate(right).getTime() - getActivityDate(left).getTime()
      )
      .slice(0, 4)
      .map((payment) => ({
        id: String(payment.id),
        title: payment.parent_name || "Unknown payer",
        subtitle: payment.student_name
          ? `Student: ${payment.student_name}`
          : payment.plan_type.replaceAll("_", " "),
        amount: formatCurrency(getDisplayAmount(payment)),
        status: getHealthStatus(payment),
        timestamp: dateTimeFormatter.format(getActivityDate(payment)),
      })),
  };
};

export const buildProductAdoptionMetrics = ({
  schools,
  billingLearners,
  payments,
  paymentActivities,
  supportTickets,
  supportTicketEvents,
}: {
  schools: SchoolRecord[];
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
  paymentActivities: PaymentActivityRecord[];
  supportTickets: SupportTicketRecord[];
  supportTicketEvents: SupportTicketEventRecord[];
}): ProductAdoptionMetrics => {
  const recentThreshold = getRelativeDate(30);
  const moduleSignals = new Map<ProductModule, Set<string>>(
    moduleOrder.map((module) => [module, new Set<string>()])
  );

  const schoolPayments = getSchoolPayments({ billingLearners, payments });
  const schoolPaymentActivities = getSchoolPaymentActivities({
    billingLearners,
    payments,
    paymentActivities,
  });
  const schoolSupportTickets = getSchoolSupportTickets({ schools, supportTickets });

  schoolPaymentActivities.forEach((activities, schoolId) => {
    if (activities.some((activity) => new Date(activity.created_at) >= recentThreshold)) {
      moduleSignals.get("Payments")?.add(schoolId);
    }
  });

  schoolPayments.forEach((schoolLinkedPayments, schoolId) => {
    if (
      schoolLinkedPayments.some(
        (payment) =>
          new Date(payment.updated_at || payment.created_at) >= recentThreshold
      )
    ) {
      moduleSignals.get("Payments")?.add(schoolId);
    }
  });

  const ticketById = new Map(supportTickets.map((ticket) => [ticket.id, ticket]));
  const schoolByAuthUserId = new Map(
    schools
      .filter((school) => Boolean(school.auth_user_id))
      .map((school) => [school.auth_user_id as string, school.id])
  );

  schoolSupportTickets.forEach((tickets, schoolId) => {
    tickets
      .filter((ticket) => new Date(ticket.updated_at || ticket.created_at) >= recentThreshold)
      .forEach((ticket) => {
        const module = classifySupportModule(
          `${ticket.category} ${ticket.subject} ${ticket.description}`
        );

        if (module) {
          moduleSignals.get(module)?.add(schoolId);
        }
      });
  });

  supportTicketEvents
    .filter((event) => new Date(event.created_at) >= recentThreshold)
    .forEach((event) => {
      const ticket = ticketById.get(event.ticket_id);
      if (!ticket) {
        return;
      }

      const schoolId = schoolByAuthUserId.get(ticket.created_by);
      if (!schoolId) {
        return;
      }

      const eventContent = `${ticket.category} ${ticket.subject} ${ticket.description} ${
        event.event_type
      } ${JSON.stringify(event.metadata || {})}`;
      const module = classifySupportModule(eventContent);

      if (module) {
        moduleSignals.get(module)?.add(schoolId);
      }
    });

  const activeSchoolsCount = unique(
    moduleOrder.flatMap((module) => Array.from(moduleSignals.get(module) || []))
  ).length;

  return {
    activeSchoolsCount,
    totalSchoolsCount: schools.length,
    modules: moduleOrder.map((module) => {
      const moduleSchoolCount = (moduleSignals.get(module) || new Set()).size;

      return {
        module,
        schoolCount: moduleSchoolCount,
        adoptionRate:
          schools.length > 0
            ? Math.round((moduleSchoolCount / schools.length) * 100)
            : 0,
        badgeClass: moduleStyles[module].badgeClass,
        barClass: moduleStyles[module].barClass,
        description: moduleStyles[module].description,
      };
    }),
  };
};

export const getEmptyCustomerSatisfactionMetrics =
  (): CustomerSatisfactionMetrics => ({
    resolutionRate: 0,
    totalTickets: 0,
    openCount: 0,
    pendingCount: 0,
    resolvedCount: 0,
    closedCount: 0,
    npsLabel: "NPS unavailable",
    feedbackSummary: "No support activity has been returned yet.",
    oldestOpenLabel: "No open tickets",
    recentActivityLabel: "No recent support activity",
  });

export const buildCustomerSatisfactionMetrics = (
  ticketStats: SupportTicketStatistics | null,
  tickets: SupportTicketRecord[]
): CustomerSatisfactionMetrics => {
  if (!ticketStats) {
    return getEmptyCustomerSatisfactionMetrics();
  }

  const resolvedWork = ticketStats.resolved_count + ticketStats.closed_count;
  const resolutionRate =
    ticketStats.total_tickets > 0
      ? Math.round((resolvedWork / ticketStats.total_tickets) * 100)
      : 0;

  const openTickets = tickets.filter((ticket) => ticket.status === "Open");
  const recentTickets = [...tickets]
    .sort(
      (left, right) =>
        new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime()
    )
    .slice(0, 8);

  const categoryCounts = recentTickets.reduce<Record<string, number>>(
    (accumulator, ticket) => {
      accumulator[ticket.category] = (accumulator[ticket.category] || 0) + 1;
      return accumulator;
    },
    {}
  );

  const topCategories = Object.entries(categoryCounts)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 2)
    .map(([category, count]) => `${category} (${count})`);

  const oldestOpenTicket = [...openTickets].sort(
    (left, right) =>
      new Date(left.created_at).getTime() - new Date(right.created_at).getTime()
  )[0];

  return {
    resolutionRate,
    totalTickets: ticketStats.total_tickets,
    openCount: ticketStats.open_count,
    pendingCount: ticketStats.pending_count,
    resolvedCount: ticketStats.resolved_count,
    closedCount: ticketStats.closed_count,
    npsLabel: "NPS unavailable",
    feedbackSummary:
      topCategories.length > 0
        ? `Recent ticket themes: ${topCategories.join(" and ")}.`
        : "No ticket themes available yet.",
    oldestOpenLabel: oldestOpenTicket
      ? `Oldest open ticket from ${formatShortDate(oldestOpenTicket.created_at)}`
      : "No open tickets",
    recentActivityLabel:
      recentTickets.length > 0
        ? `Last ticket update ${formatTimestamp(recentTickets[0]?.updated_at)}`
        : "No recent support activity",
  };
};

export const buildDashboardAlerts = ({
  payments,
  collectionActivity,
  stalledSchoolCount,
  stalledSchoolTimestamp,
  supportStats,
  supportTickets,
}: {
  payments: PaymentRecord[];
  collectionActivity: CollectionActivityMetrics;
  stalledSchoolCount: number;
  stalledSchoolTimestamp?: string | null;
  supportStats: SupportTicketStatistics | null;
  supportTickets: SupportTicketRecord[];
}): DashboardAlert[] => {
  const alerts: DashboardAlert[] = [];

  const atRiskPayments = payments.filter(
    (payment) => payment.status === "pending" || payment.status === "overdue"
  );
  const overduePayments = payments.filter((payment) => payment.status === "overdue");
  const atRiskRatio =
    payments.length > 0
      ? Math.round((atRiskPayments.length / payments.length) * 100)
      : 0;

  if (atRiskPayments.length > 0) {
    alerts.push({
      id: "payments-risk",
      severity: overduePayments.length > 0 || atRiskRatio >= 40 ? "high" : "medium",
      title: "Payment risk is elevated",
      description: `${pluralize(atRiskPayments.length, "payment account")} currently ${
        overduePayments.length > 0 ? "need urgent recovery" : "need follow-up"
      }.`,
      timestamp: formatTimestamp(
        getLatestTimestamp(atRiskPayments.map((payment) => payment.updated_at))
      ),
      targetNav: "finance",
    });
  }

  if (stalledSchoolCount > 0) {
    alerts.push({
      id: "onboarding-stalled",
      severity: stalledSchoolCount >= 3 ? "high" : "medium",
      title: "Schools are stalled in onboarding",
      description: `${pluralize(
        stalledSchoolCount,
        "school"
      )} have gone quiet beyond the expected onboarding window.`,
      timestamp: formatTimestamp(stalledSchoolTimestamp),
      targetNav: "schools",
    });
  }

  if (supportStats && supportStats.open_count + supportStats.pending_count > 0) {
    const unresolvedCount = supportStats.open_count + supportStats.pending_count;
    alerts.push({
      id: "support-backlog",
      severity: unresolvedCount >= 5 ? "high" : "medium",
      title: "Support queue needs attention",
      description: `${pluralize(
        unresolvedCount,
        "ticket"
      )} remain unresolved across open and pending states.`,
      timestamp: formatTimestamp(
        getLatestTimestamp(supportTickets.map((ticket) => ticket.updated_at))
      ),
      targetNav: "support",
    });
  }

  if (collectionActivity.monthTrend <= -20) {
    alerts.push({
      id: "revenue-dip",
      severity: "medium",
      title: "Collections are down this month",
      description: `${collectionActivity.monthTotalLabel} collected this month, down ${Math.abs(
        collectionActivity.monthTrend
      )}% from the previous period.`,
      timestamp: "Current month",
      targetNav: "finance",
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: "stable-ops",
      severity: "low",
      title: "No critical issues detected",
      description: "Payments, onboarding, and support queues look stable right now.",
      timestamp: "Live view",
      targetNav: "overview",
    });
  }

  return alerts.sort(
    (left, right) => getSeverityWeight(right.severity) - getSeverityWeight(left.severity)
  );
};

export const buildAttentionItems = ({
  stalledSchoolCount,
  pendingSchoolCount,
  overduePaymentCount,
  pendingPaymentCount,
  supportStats,
  suspendedSchoolCount,
}: {
  stalledSchoolCount: number;
  pendingSchoolCount: number;
  overduePaymentCount: number;
  pendingPaymentCount: number;
  supportStats: SupportTicketStatistics | null;
  suspendedSchoolCount: number;
}): AttentionItem[] => {
  const items: AttentionItem[] = [];

  if (stalledSchoolCount > 0) {
    items.push({
      id: "attention-onboarding",
      severity: stalledSchoolCount >= 3 ? "high" : "medium",
      title: `${pluralize(stalledSchoolCount, "school")} stuck in onboarding`,
      description: "Review stalled schools and push them back into the pipeline.",
      ctaLabel: "Open task queue",
      targetNav: "task-management",
      priorityScore: 100 + stalledSchoolCount,
    });
  }

  if (pendingSchoolCount > 0 && stalledSchoolCount === 0) {
    items.push({
      id: "attention-pipeline",
      severity: "low",
      title: `${pluralize(pendingSchoolCount, "school")} still in the pipeline`,
      description: "Keep onboarding momentum up and close out schools already in flight.",
      ctaLabel: "Open task queue",
      targetNav: "task-management",
      priorityScore: 60 + pendingSchoolCount,
    });
  }

  if (overduePaymentCount > 0 || pendingPaymentCount > 0) {
    const count = overduePaymentCount > 0 ? overduePaymentCount : pendingPaymentCount;
    items.push({
      id: "attention-payments",
      severity: overduePaymentCount > 0 ? "high" : "medium",
      title: `${pluralize(count, "payment batch")} need recovery`,
      description:
        overduePaymentCount > 0
          ? "Escalate overdue payment accounts and check collection follow-ups."
          : "Pending payment accounts need confirmation before they slip overdue.",
      ctaLabel: "Open resolution flow",
      targetNav: "task-management",
      priorityScore: 90 + overduePaymentCount + pendingPaymentCount,
    });
  }

  if (supportStats && supportStats.open_count > 0) {
    items.push({
      id: "attention-support",
      severity: supportStats.open_count >= 4 ? "high" : "medium",
      title: `${pluralize(supportStats.open_count, "open support ticket")} waiting`,
      description: "Triage the open support queue to keep customer sentiment healthy.",
      ctaLabel: "Open task queue",
      targetNav: "task-management",
      priorityScore: 80 + supportStats.open_count,
    });
  }

  if (suspendedSchoolCount > 0) {
    items.push({
      id: "attention-suspended-schools",
      severity: "medium",
      title: `${pluralize(suspendedSchoolCount, "school")} currently suspended`,
      description: "Confirm whether any suspended accounts need intervention or follow-up.",
      ctaLabel: "Review schools",
      targetNav: "schools",
      priorityScore: 70 + suspendedSchoolCount,
    });
  }

  if (items.length === 0) {
    items.push({
      id: "attention-clear",
      severity: "low",
      title: "Nothing urgent right now",
      description: "The main queues are clear. Use this time to review growth and adoption.",
      ctaLabel: "Stay on overview",
      targetNav: "overview",
      priorityScore: 1,
    });
  }

  return items.sort((left, right) => right.priorityScore - left.priorityScore);
};
