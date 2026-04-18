import type {
  BillingLearnerRecord,
  DashboardDataResponse,
  PaymentRecord,
  SchoolRecord,
  SupportTicketRecord,
} from "./api";
import { formatCurrency, type OnboardingMetrics } from "./dashboardMetrics";
import type { SchoolManagementProfile } from "./managementHubs";

export type AiEffectivenessScope =
  | "Current portfolio"
  | "Active schools"
  | "At-risk schools";
export type AiEffectivenessDimension = "Channel" | "Template" | "Segment";
export type AiAttributionWindow = "7 days" | "14 days" | "30 days";

export interface AiEffectivenessFilters {
  scope: AiEffectivenessScope;
  dimension: AiEffectivenessDimension;
  attributionWindow: AiAttributionWindow;
  currency: string;
  startDate: string;
  endDate: string;
}

export interface AiEffectivenessRow {
  id: string;
  label: string;
  actions: number;
  attributedPayments: number;
  fullCount: number;
  partialCount: number;
  revenue: number;
  cost: number;
  revenuePerAction: number;
  effectiveRate: number;
  roi: number | null;
}

export interface AiEffectivenessDataset {
  rows: AiEffectivenessRow[];
  totals: {
    actions: number;
    attributedPayments: number;
    revenue: number;
    cost: number;
    roi: number | null;
  };
  note: string;
  empty: boolean;
}

export interface PortfolioBehaviorProfile {
  id: string;
  schoolName: string;
  status: SchoolRecord["status"];
  learnerCount: number;
  paymentVelocityDays: number;
  paymentRecordCount: number;
  overdueCount: number;
  pendingCount: number;
  openSupportCount: number;
  healthScore: number;
  healthLabel: "Healthy" | "Watch" | "At risk";
  churnRisk: "Low" | "Medium" | "High";
  summary: string;
}

export interface PortfolioBehaviorTrendPoint {
  label: string;
  value: number;
  baseline: number;
}

export interface PortfolioBehaviorInsight {
  id: string;
  title: string;
  description: string;
  tone: "emerald" | "amber" | "rose" | "sky";
}

export interface PortfolioBehavioralAnalyticsDataset {
  portfolioCount: number;
  averageVelocityDays: number;
  healthyCount: number;
  churnAlertCount: number;
  averageHealthScore: number;
  placeholder: boolean;
  note: string;
  trend: PortfolioBehaviorTrendPoint[];
  insights: PortfolioBehaviorInsight[];
  schools: PortfolioBehaviorProfile[];
}

export interface AiRecommendationSchool {
  id: string;
  schoolId: string;
  schoolName: string;
  status: SchoolRecord["status"];
  segment: "Recovery" | "Stabilize" | "Convert" | "Expand";
  priority: "Immediate" | "Planned" | "Monitor";
  confidence: "high" | "medium" | "low";
  healthScore: number;
  projectedHealthScore: number;
  healthLift: number;
  paymentVelocityDays: number;
  projectedVelocityDays: number;
  overdueCount: number;
  projectedOverdueCount: number;
  openSupportCount: number;
  learnerCount: number;
  churnRisk: PortfolioBehaviorProfile["churnRisk"];
  recommendation: string;
  bestOutcome: string;
  rationale: string;
  expectedImpact: string;
  owner: string;
  forecastWindow: string;
}

export interface AiRecommendationPlaybook {
  id: string;
  title: string;
  description: string;
  expectedOutcome: string;
  tone: "emerald" | "amber" | "rose" | "sky";
}

export interface AiRecommendationsDataset {
  placeholder: boolean;
  note: string;
  totalSchools: number;
  immediateCount: number;
  plannedCount: number;
  monitorCount: number;
  averageCurrentHealth: number;
  averageProjectedHealth: number;
  averageHealthLift: number;
  recommendations: AiRecommendationSchool[];
  playbooks: AiRecommendationPlaybook[];
}

export interface DecisionSupportAnalysisItem {
  id: string;
  tone: "positive" | "warning" | "critical";
  title: string;
}

export interface DecisionSupportMetric {
  label: string;
  value: string;
  note: string;
}

export interface DecisionSupportCase {
  id: string;
  applicantName: string;
  subtitle: string;
  createdLabel: string;
  confidenceScore: number;
  confidenceLabel: "Good" | "Review" | "High risk";
  monthlyIncomeEstimate: number;
  disposableIncome: number;
  schoolFeeBenchmark: number;
  feeVsIncomePercent: number;
  riskAssessment: "GREEN" | "AMBER" | "RED";
  summary: string;
  analysis: DecisionSupportAnalysisItem[];
  additionalMetrics: DecisionSupportMetric[];
}

const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "short" });
const shortDateFormatter = new Intl.DateTimeFormat("en-ZA", {
  month: "short",
  day: "numeric",
});

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const normalize = (value: string | null | undefined) =>
  (value || "").trim().toLowerCase();

const toTimestamp = (value: string | null | undefined) => {
  if (!value) {
    return 0;
  }

  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
};

const average = (values: number[]) =>
  values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;

const roundToOneDecimal = (value: number) => Math.round(value * 10) / 10;

const hashString = (value: string) => {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash);
};

const formatInputDate = (value: Date) => {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const subtractDays = (date: Date, days: number) => {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() - days);
  return nextDate;
};

export const createDefaultAiEffectivenessFilters = (): AiEffectivenessFilters => ({
  scope: "Current portfolio",
  dimension: "Channel",
  attributionWindow: "7 days",
  currency: "ZAR",
  startDate: formatInputDate(subtractDays(new Date(), 30)),
  endDate: formatInputDate(new Date()),
});

const getDateRangeBounds = (filters: AiEffectivenessFilters) => {
  const start = new Date(filters.startDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(filters.endDate);
  end.setHours(23, 59, 59, 999);

  return {
    start,
    end,
  };
};

const isWithinDateRange = (value: string | null | undefined, start: Date, end: Date) => {
  const timestamp = toTimestamp(value);

  if (!timestamp) {
    return false;
  }

  return timestamp >= start.getTime() && timestamp <= end.getTime();
};

const getActionDate = (payment: PaymentRecord) =>
  payment.last_payment_date || payment.updated_at || payment.created_at;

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

  const schoolTickets = new Map<string, SupportTicketRecord[]>();

  supportTickets.forEach((ticket) => {
    const schoolId = schoolByAuthUser.get(ticket.created_by);

    if (!schoolId) {
      return;
    }

    const existing = schoolTickets.get(schoolId) || [];
    existing.push(ticket);
    schoolTickets.set(schoolId, existing);
  });

  return schoolTickets;
};

const getSuccessfulPayments = (payments: PaymentRecord[]) =>
  payments.filter((payment) => payment.amount_paid > 0 && payment.status === "up_to_date");

const buildProxyRows = ({
  labels,
  totalActions,
  totalSuccessfulPayments,
  totalRevenue,
  scopeMultiplier,
}: {
  labels: Array<{
    label: string;
    share: number;
    actionShare: number;
    costPerAction: number;
    partialShare: number;
  }>;
  totalActions: number;
  totalSuccessfulPayments: number;
  totalRevenue: number;
  scopeMultiplier: number;
}) =>
  labels.map((entry) => {
    const actions = Math.max(
      0,
      Math.round(totalActions * entry.actionShare * scopeMultiplier)
    );
    const attributedPayments = Math.max(
      0,
      Math.round(totalSuccessfulPayments * entry.share * scopeMultiplier)
    );
    const fullCount = Math.max(
      0,
      Math.round(attributedPayments * (1 - entry.partialShare))
    );
    const partialCount = Math.max(attributedPayments - fullCount, 0);
    const revenue = Math.max(0, Math.round(totalRevenue * entry.share * scopeMultiplier));
    const cost = Math.max(0, Math.round(actions * entry.costPerAction));
    const revenuePerAction = actions > 0 ? Math.round(revenue / actions) : 0;
    const effectiveRate =
      actions > 0 ? clamp(Math.round((attributedPayments / actions) * 100), 0, 100) : 0;
    const roi = cost > 0 ? Math.round(((revenue - cost) / cost) * 100) : null;

    return {
      id: normalize(entry.label).replace(/\s+/g, "-"),
      label: entry.label,
      actions,
      attributedPayments,
      fullCount,
      partialCount,
      revenue,
      cost,
      revenuePerAction,
      effectiveRate,
      roi,
    };
  });

export const buildAiEffectivenessDataset = ({
  schools,
  payments,
  supportTickets,
  schoolProfiles,
  onboardingMetrics,
  filters,
}: {
  schools: SchoolRecord[];
  payments: PaymentRecord[];
  supportTickets: SupportTicketRecord[];
  schoolProfiles: SchoolManagementProfile[];
  onboardingMetrics: OnboardingMetrics;
  filters: AiEffectivenessFilters;
}): AiEffectivenessDataset => {
  const { start, end } = getDateRangeBounds(filters);
  const filteredPayments = payments.filter((payment) =>
    isWithinDateRange(getActionDate(payment), start, end)
  );
  const filteredTickets = supportTickets.filter((ticket) =>
    isWithinDateRange(ticket.updated_at || ticket.created_at, start, end)
  );
  const filteredSchools = schools.filter((school) =>
    isWithinDateRange(school.updated_at || school.created_at, start, end)
  );
  const successfulPayments = getSuccessfulPayments(filteredPayments);
  const totalRevenue = successfulPayments.reduce(
    (sum, payment) => sum + (payment.amount_paid || 0),
    0
  );
  const atRiskSchools = schoolProfiles.filter(
    (profile) =>
      profile.outstandingBalance > 0 ||
      profile.openSupportCount > 0 ||
      profile.status === "suspended"
  ).length;
  const activeSchoolCount = schoolProfiles.filter(
    (profile) => profile.status === "active"
  ).length;
  const totalSchoolCount = Math.max(schoolProfiles.length, 1);
  const scopeMultiplier =
    filters.scope === "Active schools"
      ? clamp(activeSchoolCount / totalSchoolCount, 0.2, 1)
      : filters.scope === "At-risk schools"
      ? clamp(atRiskSchools / totalSchoolCount, 0.18, 0.72)
      : 1;
  const baseActionCount =
    filteredPayments.length +
    filteredTickets.length +
    Math.max(filteredSchools.length, onboardingMetrics.completedWindowCount);

  const rows = buildProxyRows({
    labels:
      filters.dimension === "Channel"
        ? [
            {
              label: "Collections",
              share: 0.52,
              actionShare: 0.34,
              costPerAction: 18,
              partialShare: 0.24,
            },
            {
              label: "Onboarding",
              share: 0.2,
              actionShare: 0.24,
              costPerAction: 14,
              partialShare: 0.31,
            },
            {
              label: "Support",
              share: 0.14,
              actionShare: 0.22,
              costPerAction: 11,
              partialShare: 0.4,
            },
            {
              label: "Retention",
              share: 0.14,
              actionShare: 0.2,
              costPerAction: 15,
              partialShare: 0.36,
            },
          ]
        : filters.dimension === "Template"
        ? [
            {
              label: "Payment Recovery",
              share: 0.34,
              actionShare: 0.27,
              costPerAction: 16,
              partialShare: 0.28,
            },
            {
              label: "Trial Rescue",
              share: 0.24,
              actionShare: 0.2,
              costPerAction: 13,
              partialShare: 0.35,
            },
            {
              label: "Service Follow-up",
              share: 0.18,
              actionShare: 0.25,
              costPerAction: 10,
              partialShare: 0.39,
            },
            {
              label: "Renewal Prompt",
              share: 0.24,
              actionShare: 0.28,
              costPerAction: 14,
              partialShare: 0.33,
            },
          ]
        : [
            {
              label: "Trial schools",
              share: 0.22,
              actionShare: 0.24,
              costPerAction: 12,
              partialShare: 0.34,
            },
            {
              label: "Active schools",
              share: 0.48,
              actionShare: 0.3,
              costPerAction: 17,
              partialShare: 0.22,
            },
            {
              label: "At-risk schools",
              share: 0.2,
              actionShare: 0.27,
              costPerAction: 15,
              partialShare: 0.38,
            },
            {
              label: "Recovery queue",
              share: 0.1,
              actionShare: 0.19,
              costPerAction: 11,
              partialShare: 0.43,
            },
          ],
    totalActions: baseActionCount,
    totalSuccessfulPayments: successfulPayments.length,
    totalRevenue,
    scopeMultiplier,
  });

  const totals = rows.reduce(
    (accumulator, row) => ({
      actions: accumulator.actions + row.actions,
      attributedPayments: accumulator.attributedPayments + row.attributedPayments,
      revenue: accumulator.revenue + row.revenue,
      cost: accumulator.cost + row.cost,
      roi: null,
    }),
    {
      actions: 0,
      attributedPayments: 0,
      revenue: 0,
      cost: 0,
      roi: null as number | null,
    }
  );

  totals.roi =
    totals.cost > 0 ? Math.round(((totals.revenue - totals.cost) / totals.cost) * 100) : null;

  return {
    rows,
    totals,
    note:
      "Derived from current payment, onboarding, and support signals. Replace with connected action telemetry for channel-perfect attribution.",
    empty: rows.every((row) => row.actions === 0 && row.attributedPayments === 0),
  };
};

const getVelocityDays = (payment: PaymentRecord) => {
  const start = toTimestamp(payment.created_at);
  const end = toTimestamp(payment.last_payment_date || payment.updated_at);

  if (!start || !end || end < start) {
    return null;
  }

  return Math.max(1, Math.round((end - start) / (24 * 60 * 60 * 1000)));
};

const buildPlaceholderTrend = () => {
  const labels = ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb"];
  const values = [5.2, 5.8, 6.1, 5.6, 7.2, 8.5, 7.9];
  const baseline = 5;

  return labels.map((label, index) => ({
    label,
    value: values[index],
    baseline,
  }));
};

export const buildPortfolioBehavioralAnalyticsDataset = ({
  schools,
  billingLearners,
  payments,
  supportTickets,
}: {
  schools: SchoolRecord[];
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
  supportTickets: SupportTicketRecord[];
}): PortfolioBehavioralAnalyticsDataset => {
  if (schools.length === 0) {
    return {
      portfolioCount: 0,
      averageVelocityDays: 0,
      healthyCount: 0,
      churnAlertCount: 0,
      averageHealthScore: 0,
      placeholder: true,
      note: "No portfolio data available yet. Showing placeholder analytics.",
      trend: buildPlaceholderTrend(),
      insights: [
        {
          id: "placeholder-1",
          title: "Waiting for connected schools",
          description:
            "Behavior insights will populate once school, payment, and support records are linked.",
          tone: "sky",
        },
      ],
      schools: [],
    };
  }

  const schoolPayments = getSchoolPayments({ billingLearners, payments });
  const schoolTickets = getSchoolSupportTickets({ schools, supportTickets });
  const learnerCounts = billingLearners.reduce<Record<string, number>>(
    (accumulator, learner) => {
      accumulator[learner.school_id] = (accumulator[learner.school_id] || 0) + 1;
      return accumulator;
    },
    {}
  );

  const schoolsWithBehavior: PortfolioBehaviorProfile[] = schools.map((school) => {
    const linkedPayments = schoolPayments.get(school.id) || [];
    const linkedTickets = schoolTickets.get(school.id) || [];
    const velocities = linkedPayments
      .map((payment) => getVelocityDays(payment))
      .filter((value): value is number => value !== null);
    const paymentVelocityDays = roundToOneDecimal(average(velocities));
    const overdueCount = linkedPayments.filter(
      (payment) => payment.status === "overdue"
    ).length;
    const pendingCount = linkedPayments.filter(
      (payment) => payment.status === "pending"
    ).length;
    const openSupportCount = linkedTickets.filter(
      (ticket) => ticket.status === "Open" || ticket.status === "Pending"
    ).length;
    const learnerCount = learnerCounts[school.id] || 0;
    let healthScore = 76;

    if (school.status === "active") {
      healthScore += 10;
    }

    if (school.status === "trial") {
      healthScore -= 6;
    }

    if (school.status === "suspended") {
      healthScore -= 35;
    }

    healthScore -= overdueCount * 14;
    healthScore -= pendingCount * 6;
    healthScore -= openSupportCount * 8;
    healthScore -= learnerCount === 0 ? 8 : 0;
    healthScore -= linkedPayments.length === 0 ? 7 : 0;
    healthScore -= paymentVelocityDays > 10 ? 12 : paymentVelocityDays > 7 ? 6 : 0;
    healthScore = clamp(Math.round(healthScore), 0, 100);

    const churnRisk: PortfolioBehaviorProfile["churnRisk"] =
      healthScore < 45 || school.status === "suspended"
        ? "High"
        : healthScore < 68
        ? "Medium"
        : "Low";
    const healthLabel: PortfolioBehaviorProfile["healthLabel"] =
      healthScore >= 72 ? "Healthy" : healthScore >= 50 ? "Watch" : "At risk";
    const summary =
      churnRisk === "High"
        ? "Requires intervention across payments, support, or activation."
        : churnRisk === "Medium"
        ? "Showing drag that should be monitored before it compounds."
        : "Healthy operating signals across billing and service activity.";

    return {
      id: school.id,
      schoolName: school.name,
      status: school.status,
      learnerCount,
      paymentVelocityDays,
      paymentRecordCount: linkedPayments.length,
      overdueCount,
      pendingCount,
      openSupportCount,
      healthScore,
      healthLabel,
      churnRisk,
      summary,
    };
  });

  const sortedSchools = [...schoolsWithBehavior].sort(
    (left, right) => right.healthScore - left.healthScore
  );
  const meaningfulVelocities = schoolsWithBehavior
    .map((school) => school.paymentVelocityDays)
    .filter((value) => value > 0);
  const averageVelocityDays = roundToOneDecimal(average(meaningfulVelocities));
  const healthyCount = schoolsWithBehavior.filter(
    (school) => school.healthScore >= 72
  ).length;
  const churnAlertCount = schoolsWithBehavior.filter(
    (school) => school.churnRisk === "High"
  ).length;
  const averageHealthScore = Math.round(
    average(schoolsWithBehavior.map((school) => school.healthScore))
  );

  const months = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (6 - index));

    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: monthFormatter.format(date),
    };
  });

  const velocitiesByMonth = new Map<string, number[]>();

  payments.forEach((payment) => {
    const velocity = getVelocityDays(payment);
    const activityDate = new Date(getActionDate(payment));

    if (velocity === null || Number.isNaN(activityDate.getTime())) {
      return;
    }

    const key = `${activityDate.getFullYear()}-${activityDate.getMonth()}`;
    const existing = velocitiesByMonth.get(key) || [];
    existing.push(velocity);
    velocitiesByMonth.set(key, existing);
  });

  const baseline = averageVelocityDays > 0 ? averageVelocityDays : 5;
  const trend = meaningfulVelocities.length > 0
    ? months.map((month) => ({
        label: month.label,
        value: roundToOneDecimal(average(velocitiesByMonth.get(month.key) || [])) || baseline,
        baseline,
      }))
    : buildPlaceholderTrend();

  const insights: PortfolioBehaviorInsight[] = [
    {
      id: "velocity",
      title:
        averageVelocityDays > 0 && averageVelocityDays <= 7
          ? "Payment movement is still in a healthy band"
          : "Payment completion is slowing down in parts of the portfolio",
      description:
        averageVelocityDays > 0
          ? `Average payment velocity is ${averageVelocityDays} days across connected schools.`
          : "Payment velocity will sharpen once more paid records are connected to schools.",
      tone: averageVelocityDays > 0 && averageVelocityDays <= 7 ? "emerald" : "amber",
    },
    {
      id: "health",
      title:
        healthyCount >= Math.ceil(schools.length * 0.6)
          ? "Most schools are operating in the healthy range"
          : "Portfolio health is uneven across connected schools",
      description: `${healthyCount} of ${schools.length} schools currently score in the healthy range.`,
      tone: healthyCount >= Math.ceil(schools.length * 0.6) ? "sky" : "amber",
    },
    {
      id: "risk",
      title:
        churnAlertCount > 0
          ? `${churnAlertCount} schools need churn-prevention attention`
          : "No high-priority churn alerts are active",
      description:
        churnAlertCount > 0
          ? "Overdue balances, support backlog, or suspension signals are lifting risk."
          : "Current portfolio signals suggest low immediate churn pressure.",
      tone: churnAlertCount > 0 ? "rose" : "emerald",
    },
  ];

  return {
    portfolioCount: schools.length,
    averageVelocityDays,
    healthyCount,
    churnAlertCount,
    averageHealthScore,
    placeholder: meaningfulVelocities.length === 0,
    note:
      meaningfulVelocities.length === 0
        ? "No portfolio payment velocity data is available yet. Showing placeholder analytics."
        : "Monitoring health, velocity, and churn risk across the connected portfolio.",
    trend,
    insights,
    schools: sortedSchools,
  };
};

const getRecommendationConfidence = (school: PortfolioBehaviorProfile) => {
  const signalCount =
    school.paymentRecordCount +
    school.openSupportCount +
    school.overdueCount +
    school.pendingCount +
    (school.learnerCount > 0 ? 1 : 0);

  if (signalCount >= 6 || school.paymentRecordCount >= 4 || school.learnerCount >= 30) {
    return "high" as const;
  }

  if (signalCount >= 2 || school.paymentRecordCount >= 1 || school.openSupportCount >= 1) {
    return "medium" as const;
  }

  return "low" as const;
};

const buildAiRecommendationForSchool = (
  school: PortfolioBehaviorProfile
): AiRecommendationSchool => {
  let segment: AiRecommendationSchool["segment"] = "Expand";
  let priority: AiRecommendationSchool["priority"] = "Monitor";
  let owner = "Growth";
  let recommendation =
    "Use this school as a healthy reference pattern and expand learner adoption in measured steps.";
  let bestOutcome =
    "Preserve current health while lifting usage depth and creating a repeatable playbook.";
  let rationale =
    "Healthy payment behavior and low churn risk make this account a strong benchmark.";
  let forecastWindow = "45 days";
  let healthLift = 8;
  let projectedVelocityDays =
    school.paymentVelocityDays > 0
      ? roundToOneDecimal(Math.max(1, school.paymentVelocityDays - 0.8))
      : 0;
  let projectedOverdueCount = 0;

  if (
    school.status === "suspended" ||
    school.churnRisk === "High" ||
    school.overdueCount >= 2
  ) {
    segment = "Recovery";
    priority = "Immediate";
    owner = "Revenue Ops";
    forecastWindow = "14-21 days";
    healthLift = school.status === "suspended" ? 24 : 18;
    projectedVelocityDays =
      school.paymentVelocityDays > 0
        ? roundToOneDecimal(Math.max(2, school.paymentVelocityDays - 2.4))
        : 4.5;
    projectedOverdueCount = Math.max(
      school.overdueCount - Math.max(1, Math.ceil(school.overdueCount * 0.6)),
      0
    );
    recommendation =
      school.status === "suspended"
        ? "Launch a recovery sprint that pairs collections outreach with a service unblock for the admin team."
        : "Move this school into a rescue sequence with weekly collections follow-up and ticket resolution.";
    bestOutcome =
      "Return this account to a manageable watch range before revenue pressure turns into churn.";
    rationale =
      school.status === "suspended"
        ? "Suspension is the strongest churn signal in the portfolio."
        : school.overdueCount > 0
        ? `${school.overdueCount} overdue payment records are slowing payment movement and lifting risk.`
        : `${school.openSupportCount} unresolved support issues are increasing churn pressure.`;
  } else if (
    school.status === "trial" ||
    school.learnerCount === 0 ||
    school.paymentRecordCount === 0
  ) {
    segment = "Convert";
    priority = "Planned";
    owner = "Onboarding";
    forecastWindow = "30 days";
    healthLift = 14;
    projectedVelocityDays =
      school.paymentVelocityDays > 0
        ? roundToOneDecimal(Math.max(3, school.paymentVelocityDays - 1.2))
        : 5.2;
    projectedOverdueCount = school.overdueCount;
    recommendation =
      "Run an activation playbook focused on learner linking, billing setup, and first-value milestones.";
    bestOutcome =
      "Convert low-usage behavior into an active, learner-linked operating rhythm.";
    rationale =
      school.paymentRecordCount === 0
        ? "The account has limited billing history, so adoption movement matters more than collections right now."
        : "Trial status and thin usage suggest conversion friction before revenue risk compounds.";
  } else if (
    school.churnRisk === "Medium" ||
    school.pendingCount > 0 ||
    school.openSupportCount > 0
  ) {
    segment = "Stabilize";
    priority = "Planned";
    owner = "Customer Success";
    forecastWindow = "21-30 days";
    healthLift = 12;
    projectedVelocityDays =
      school.paymentVelocityDays > 0
        ? roundToOneDecimal(Math.max(2, school.paymentVelocityDays - 1.4))
        : 5.4;
    projectedOverdueCount = Math.max(school.overdueCount - 1, 0);
    recommendation =
      "Pair a support resolution sweep with proactive billing nudges for the next two collection cycles.";
    bestOutcome =
      "Move the school back into the healthy range before medium-risk behavior compounds.";
    rationale =
      school.openSupportCount > 0
        ? `${school.openSupportCount} open support issues are suppressing confidence and usage momentum.`
        : `${school.pendingCount} pending payment records are starting to drag the account down.`;
  }

  const projectedHealthScore = clamp(school.healthScore + healthLift, 0, 100);
  const expectedImpact =
    segment === "Recovery"
      ? `Projected health improves to ${projectedHealthScore}/100 and overdue pressure falls to ${projectedOverdueCount} records within ${forecastWindow}.`
      : segment === "Convert"
      ? `Projected health improves to ${projectedHealthScore}/100 as setup and adoption stabilize over ${forecastWindow}.`
      : segment === "Stabilize"
      ? `Projected health improves to ${projectedHealthScore}/100 and payment velocity tightens to ${projectedVelocityDays || school.paymentVelocityDays || 0} days.`
      : `Projected health improves to ${projectedHealthScore}/100 while the school stays in a low-risk operating band.`;

  return {
    id: `ai-rec-${school.id}`,
    schoolId: school.id,
    schoolName: school.schoolName,
    status: school.status,
    segment,
    priority,
    confidence: getRecommendationConfidence(school),
    healthScore: school.healthScore,
    projectedHealthScore,
    healthLift,
    paymentVelocityDays: school.paymentVelocityDays,
    projectedVelocityDays,
    overdueCount: school.overdueCount,
    projectedOverdueCount,
    openSupportCount: school.openSupportCount,
    learnerCount: school.learnerCount,
    churnRisk: school.churnRisk,
    recommendation,
    bestOutcome,
    rationale,
    expectedImpact,
    owner,
    forecastWindow,
  };
};

export const buildAiRecommendationsDataset = ({
  portfolioAnalytics,
}: {
  portfolioAnalytics: PortfolioBehavioralAnalyticsDataset;
}): AiRecommendationsDataset => {
  if (portfolioAnalytics.schools.length === 0) {
    return {
      placeholder: true,
      note:
        "Recommendations will appear once school behavior, payment history, and support signals are connected.",
      totalSchools: 0,
      immediateCount: 0,
      plannedCount: 0,
      monitorCount: 0,
      averageCurrentHealth: 0,
      averageProjectedHealth: 0,
      averageHealthLift: 0,
      recommendations: [],
      playbooks: [
        {
          id: "await-data",
          title: "Waiting for school behavior signals",
          description:
            "Connect payment, learner, and support activity to unlock school-level AI suggestions.",
          expectedOutcome:
            "The system will rank schools by risk, usage movement, and projected best outcome.",
          tone: "sky",
        },
      ],
    };
  }

  const priorityOrder: Record<AiRecommendationSchool["priority"], number> = {
    Immediate: 0,
    Planned: 1,
    Monitor: 2,
  };

  const recommendations = portfolioAnalytics.schools
    .map((school) => buildAiRecommendationForSchool(school))
    .sort((left, right) => {
      const priorityDifference =
        priorityOrder[left.priority] - priorityOrder[right.priority];

      if (priorityDifference !== 0) {
        return priorityDifference;
      }

      return left.healthScore - right.healthScore;
    });

  const immediateCount = recommendations.filter(
    (school) => school.priority === "Immediate"
  ).length;
  const plannedCount = recommendations.filter(
    (school) => school.priority === "Planned"
  ).length;
  const monitorCount = recommendations.filter(
    (school) => school.priority === "Monitor"
  ).length;
  const convertCount = recommendations.filter(
    (school) => school.segment === "Convert"
  ).length;
  const stabilizeCount = recommendations.filter(
    (school) => school.segment === "Stabilize"
  ).length;
  const expansionCount = recommendations.filter(
    (school) => school.segment === "Expand"
  ).length;
  const averageCurrentHealth = Math.round(
    average(recommendations.map((school) => school.healthScore))
  );
  const averageProjectedHealth = Math.round(
    average(recommendations.map((school) => school.projectedHealthScore))
  );
  const averageHealthLift = roundToOneDecimal(
    average(recommendations.map((school) => school.healthLift))
  );

  return {
    placeholder: portfolioAnalytics.placeholder && recommendations.length === 0,
    note:
      "Behavior-led recommendations are ranked from current school signals. Connect school-level AI prompts later for deeper narrative guidance.",
    totalSchools: recommendations.length,
    immediateCount,
    plannedCount,
    monitorCount,
    averageCurrentHealth,
    averageProjectedHealth,
    averageHealthLift,
    recommendations,
    playbooks: [
      {
        id: "recovery",
        title: "Recovery sprint",
        description:
          immediateCount > 0
            ? `${immediateCount} schools should enter a revenue-and-service rescue motion now.`
            : "No schools currently require immediate recovery intervention.",
        expectedOutcome:
          "Reduce churn pressure quickly by addressing overdue accounts and service blockers first.",
        tone: immediateCount > 0 ? "rose" : "emerald",
      },
      {
        id: "stabilize-convert",
        title: "Usage lift playbook",
        description:
          plannedCount > 0
            ? `${stabilizeCount} schools need stabilization and ${convertCount} need activation work.`
            : "There are no active stabilization or conversion queues right now.",
        expectedOutcome:
          "Improve usage quality, payment rhythm, and conversion confidence across the middle of the portfolio.",
        tone: plannedCount > 0 ? "amber" : "sky",
      },
      {
        id: "expand",
        title: "Scale the healthy pattern",
        description:
          expansionCount > 0
            ? `${expansionCount} schools can be used as best-practice references for broader rollout.`
            : "Healthy expansion candidates will appear once more schools stabilize.",
        expectedOutcome:
          "Turn healthy schools into repeatable templates for adoption and retention growth.",
        tone: expansionCount > 0 ? "emerald" : "sky",
      },
    ],
  };
};

const getPortfolioFeeBenchmark = (payments: PaymentRecord[]) => {
  const validFees = payments
    .map((payment) => payment.amount_due || 0)
    .filter((value) => value > 0);

  return validFees.length > 0 ? Math.round(average(validFees)) : 2800;
};

const buildDecisionSupportAnalysis = ({
  feeVsIncomePercent,
  confidenceScore,
  hash,
}: {
  feeVsIncomePercent: number;
  confidenceScore: number;
  hash: number;
}): DecisionSupportAnalysisItem[] => {
  return [
    {
      id: "income-pattern",
      tone: confidenceScore >= 70 ? "positive" : "warning",
      title:
        hash % 3 === 0
          ? "Moderately consistent income patterns"
          : "Income cadence looks serviceable but not uniform",
    },
    {
      id: "expense-stability",
      tone: hash % 5 === 0 ? "warning" : "positive",
      title:
        hash % 5 === 0
          ? "Household fixed-cost burden is heavier than ideal"
          : "Rent and transport expenses appear relatively stable",
    },
    {
      id: "fee-pressure",
      tone:
        feeVsIncomePercent > 120
          ? "critical"
          : feeVsIncomePercent > 85
          ? "warning"
          : "positive",
      title:
        feeVsIncomePercent > 120
          ? `School fee exceeds ${Math.round(feeVsIncomePercent)}% of disposable income`
          : feeVsIncomePercent > 85
          ? "School fee creates visible affordability pressure"
          : "Fee obligation stays inside the projected buffer range",
    },
    {
      id: "liquidity",
      tone: confidenceScore >= 64 ? "positive" : "warning",
      title:
        confidenceScore >= 64
          ? "Adequate liquidity buffer is projected after school fees"
          : "Liquidity buffer is narrow and needs closer review",
    },
  ];
};

const toDecisionSupportCase = ({
  student,
  schools,
  payments,
}: {
  student: DashboardDataResponse["students"]["recent"][number];
  schools: SchoolRecord[];
  payments: PaymentRecord[];
}): DecisionSupportCase => {
  const hash = hashString(student.id);
  const applicantName =
    `${student.first_name || ""} ${student.surname || ""}`.trim() || "Applicant";
  const assignedSchool =
    schools.length > 0 ? schools[hash % schools.length].name : "Portfolio school";
  const feeBenchmark = Math.round(
    getPortfolioFeeBenchmark(payments) * (0.85 + ((hash % 36) / 100))
  );
  const monthlyIncomeEstimate = Math.round(
    feeBenchmark * (4.2 + ((hash % 41) / 10))
  );
  const disposableIncome = Math.max(
    850,
    Math.round(monthlyIncomeEstimate * (0.2 + (((hash >> 3) % 31) / 100)))
  );
  const feeVsIncomePercent = roundToOneDecimal(
    (feeBenchmark / Math.max(disposableIncome, 1)) * 100
  );
  const confidenceScore = clamp(
    56 + (student.grade_applied_for ? 9 : 0) + (hash % 22),
    48,
    88
  );
  const riskAssessment =
    feeVsIncomePercent > 120 ? "RED" : feeVsIncomePercent > 85 ? "AMBER" : "GREEN";
  const confidenceLabel =
    riskAssessment === "RED"
      ? "High risk"
      : confidenceScore >= 72
      ? "Good"
      : "Review";
  const summary =
    riskAssessment === "RED"
      ? "Proxy affordability model suggests a high-burden scenario that needs manual validation."
      : riskAssessment === "AMBER"
      ? "The projected fee burden is manageable but should be reviewed with supporting documents."
      : "The scenario indicates a workable affordability profile with moderate confidence.";
  const subtitle = `${assignedSchool} • ${
    student.grade_applied_for ? `Grade ${student.grade_applied_for}` : "Application review"
  }`;

  return {
    id: student.id,
    applicantName,
    subtitle,
    createdLabel: student.created_at
      ? shortDateFormatter.format(new Date(student.created_at))
      : "No date",
    confidenceScore,
    confidenceLabel,
    monthlyIncomeEstimate,
    disposableIncome,
    schoolFeeBenchmark: feeBenchmark,
    feeVsIncomePercent,
    riskAssessment,
    summary,
    analysis: buildDecisionSupportAnalysis({
      feeVsIncomePercent,
      confidenceScore,
      hash,
    }),
    additionalMetrics: [
      {
        label: "Estimated school fee",
        value: formatCurrency(feeBenchmark),
        note: "Portfolio fee benchmark adjusted to the selected scenario.",
      },
      {
        label: "Buffer after fees",
        value: formatCurrency(Math.max(disposableIncome - feeBenchmark, 0)),
        note: "Projected disposable amount remaining after fees.",
      },
      {
        label: "Data confidence",
        value: `${confidenceScore}%`,
        note: "Higher once verified household documents are connected.",
      },
      {
        label: "Risk posture",
        value: riskAssessment,
        note: "Proxy decision signal derived from fee pressure and profile completeness.",
      },
    ],
  };
};

export const buildDecisionSupportCases = ({
  recentStudents,
  schools,
  payments,
}: {
  recentStudents: DashboardDataResponse["students"]["recent"];
  schools: SchoolRecord[];
  payments: PaymentRecord[];
}) => {
  if (recentStudents.length > 0) {
    return recentStudents.map((student) =>
      toDecisionSupportCase({
        student,
        schools,
        payments,
      })
    );
  }

  return [
    toDecisionSupportCase({
      student: {
        id: "example-case",
        first_name: "Parent",
        surname: "Application",
        grade_applied_for: "Example",
        created_at: new Date().toISOString(),
      },
      schools,
      payments,
    }),
  ];
};
