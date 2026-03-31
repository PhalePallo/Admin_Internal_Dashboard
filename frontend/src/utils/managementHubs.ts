import type {
  BillingLearnerRecord,
  PaymentActivityRecord,
  PaymentRecord,
  SchoolRecord,
  SupportTicketEventRecord,
  SupportTicketRecord,
} from "./api";
import { formatCurrency, type OnboardingMetrics } from "./dashboardMetrics";

const normalize = (value: string | null | undefined) =>
  (value || "").trim().toLowerCase();

const daysBetween = (dateValue: string) =>
  Math.floor((Date.now() - new Date(dateValue).getTime()) / (1000 * 60 * 60 * 24));

const getTermStart = () => {
  const date = new Date();
  date.setDate(date.getDate() - 89);
  return date;
};

const toTitleCase = (value: string) =>
  value
    .replaceAll("_", " ")
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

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

const getSchoolSupportEvents = ({
  schools,
  supportTickets,
  supportTicketEvents,
}: {
  schools: SchoolRecord[];
  supportTickets: SupportTicketRecord[];
  supportTicketEvents: SupportTicketEventRecord[];
}) => {
  const schoolByAuthUser = new Map<string, string>();
  schools.forEach((school) => {
    if (school.auth_user_id) {
      schoolByAuthUser.set(school.auth_user_id, school.id);
    }
  });

  const ticketById = new Map(supportTickets.map((ticket) => [ticket.id, ticket]));
  const schoolEvents = new Map<string, SupportTicketEventRecord[]>();

  supportTicketEvents.forEach((event) => {
    const ticket = ticketById.get(event.ticket_id);
    if (!ticket) {
      return;
    }

    const schoolId = schoolByAuthUser.get(ticket.created_by);
    if (!schoolId) {
      return;
    }

    const existing = schoolEvents.get(schoolId) || [];
    existing.push(event);
    schoolEvents.set(schoolId, existing);
  });

  return schoolEvents;
};

const getTopPlanLabel = (payments: PaymentRecord[]) => {
  const planCounts = payments.reduce<Record<string, number>>((accumulator, payment) => {
    const label = toTitleCase(payment.plan_type);
    accumulator[label] = (accumulator[label] || 0) + 1;
    return accumulator;
  }, {});

  return (
    Object.entries(planCounts).sort((left, right) => right[1] - left[1])[0]?.[0] ||
    "No plan mix yet"
  );
};

const extractIssueLabel = (activity: PaymentActivityRecord) => {
  const details = activity.details || {};
  const candidates = [
    details.reason,
    details.failure_reason,
    details.message,
    details.status,
  ].filter((value): value is string => typeof value === "string" && value.trim().length > 0);

  if (candidates.length > 0) {
    return candidates[0];
  }

  return toTitleCase(activity.activity_type);
};

export interface SchoolManagementProfile {
  id: string;
  name: string;
  code: string;
  status: "trial" | "active" | "suspended";
  adminName: string | null;
  adminEmail: string | null;
  trialDays: number;
  trialStartsAt: string | null;
  trialEndsAt: string | null;
  studentCount: number;
  paymentAccountCount: number;
  upToDatePaymentCount: number;
  collections: number;
  outstandingBalance: number;
  openSupportCount: number;
  recentTicketCount: number;
  createdAt: string;
  updatedAt: string;
  lastCollectionAt: string | null;
}

export interface TaskQueueMetric {
  label: string;
  value: number;
  tone: string;
  note: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  owner: string;
  dueLabel: string;
  tone: string;
}

export interface TaskManagementMetrics {
  queueMetrics: TaskQueueMetric[];
  onboardingTasks: TaskItem[];
  supportTasks: TaskItem[];
  paymentTasks: TaskItem[];
}

export interface FinanceSchoolMetric {
  schoolName: string;
  collections: string;
  outstanding: string;
  risk: "Low" | "Medium" | "High";
}

export interface FinanceFailureMetric {
  reason: string;
  count: number;
}

export interface FinanceMetrics {
  totalCollections: string;
  collectedToday: string;
  collectedThisWeek: string;
  collectedThisTerm: string;
  projectedCashFlow: string;
  atRiskRevenue: string;
  outstandingBalance: string;
  onTimeRate: number;
  lateRate: number;
  topPlanLabel: string;
  schoolMetrics: FinanceSchoolMetric[];
  failureMetrics: FinanceFailureMetric[];
}

export const buildSchoolManagementProfiles = ({
  schools,
  billingLearners,
  payments,
  supportTickets,
}: {
  schools: SchoolRecord[];
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
  supportTickets: SupportTicketRecord[];
}): SchoolManagementProfile[] => {
  const schoolPayments = getSchoolPayments({ billingLearners, payments });
  const schoolSupportTickets = getSchoolSupportTickets({ schools, supportTickets });
  const learnerCounts = billingLearners.reduce<Record<string, number>>(
    (accumulator, learner) => {
      accumulator[learner.school_id] = (accumulator[learner.school_id] || 0) + 1;
      return accumulator;
    },
    {}
  );
  const recentThreshold = Date.now() - 30 * 24 * 60 * 60 * 1000;

  return [...schools]
    .sort(
      (left, right) =>
        new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime()
    )
    .map((school) => {
    const linkedPayments = schoolPayments.get(school.id) || [];
    const linkedSupportTickets = schoolSupportTickets.get(school.id) || [];

    const collections = linkedPayments.reduce(
      (sum, payment) => sum + (payment.amount_paid || 0),
      0
    );
    const outstandingBalance = linkedPayments.reduce(
      (sum, payment) =>
        sum + Math.max((payment.amount_due || 0) - (payment.amount_paid || 0), 0),
      0
    );

    const upToDateCount = linkedPayments.filter(
      (payment) => payment.status === "up_to_date"
    ).length;
    const openSupportCount = linkedSupportTickets.filter(
      (ticket) => ticket.status === "Open" || ticket.status === "Pending"
    ).length;
    const recentTicketCount = linkedSupportTickets.filter(
      (ticket) => new Date(ticket.updated_at).getTime() >= recentThreshold
    ).length;
    const lastCollectionAt =
      linkedPayments
        .filter((payment) => payment.amount_paid > 0)
        .map(
          (payment) =>
            payment.last_payment_date || payment.updated_at || payment.created_at
        )
        .filter(Boolean)
        .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0] ||
      null;

    return {
      id: school.id,
      name: school.name,
      code: school.code,
      status: school.status,
      adminName: school.admin_name || null,
      adminEmail: school.admin_email || null,
      trialDays: school.trial_days,
      trialStartsAt: school.trial_starts_at,
      trialEndsAt: school.trial_ends_at,
      studentCount: learnerCounts[school.id] || 0,
      paymentAccountCount: linkedPayments.length,
      upToDatePaymentCount: upToDateCount,
      collections,
      outstandingBalance,
      openSupportCount,
      recentTicketCount,
      createdAt: school.created_at,
      updatedAt: school.updated_at,
      lastCollectionAt,
    };
  });
};

export const buildTaskManagementMetrics = ({
  onboardingMetrics,
  payments,
  supportTickets,
}: {
  onboardingMetrics: OnboardingMetrics;
  payments: PaymentRecord[];
  supportTickets: SupportTicketRecord[];
}): TaskManagementMetrics => {
  const stalledSchools = onboardingMetrics.stalledSchools;
  const unresolvedSupport = supportTickets
    .filter((ticket) => ticket.status === "Open" || ticket.status === "Pending")
    .sort(
      (left, right) =>
        new Date(left.updated_at).getTime() - new Date(right.updated_at).getTime()
    );

  const onboardingTasks = stalledSchools.slice(0, 4).map((school) => ({
    id: `onboarding-${school.id}`,
    title: `${school.name} needs onboarding follow-up`,
    description: "This school is still in trial and has gone quiet beyond the expected window.",
    owner: "Operations queue",
    dueLabel: school.lastActivityAt
      ? `${daysBetween(school.lastActivityAt)} days idle`
      : "No activity logged",
    tone: "bg-rose-50 text-rose-700",
  }));

  const supportTasks = unresolvedSupport.slice(0, 4).map((ticket) => ({
    id: `support-${ticket.id}`,
    title: ticket.subject,
    description: ticket.category,
    owner: ticket.assigned_to || "Unassigned",
    dueLabel: `${daysBetween(ticket.updated_at)} days since update`,
    tone:
      ticket.status === "Open"
        ? "bg-rose-50 text-rose-700"
        : "bg-amber-50 text-amber-700",
  }));

  const paymentTasks = payments
    .filter((payment) => payment.status === "pending" || payment.status === "overdue")
    .slice(0, 4)
    .map((payment) => ({
      id: `payment-${payment.id}`,
      title: `${payment.parent_name || "Parent account"} payment follow-up`,
      description:
        payment.status === "overdue"
          ? "Escalate overdue payment account."
          : "Confirm pending collection status.",
      owner: "Collections queue",
      dueLabel: payment.next_due_date
        ? `Due ${new Date(payment.next_due_date).toLocaleDateString()}`
        : "Needs review",
      tone:
        payment.status === "overdue"
          ? "bg-rose-50 text-rose-700"
          : "bg-amber-50 text-amber-700",
    }));

  return {
    queueMetrics: [
      {
        label: "Onboarding queue",
        value: onboardingMetrics.pipelineCount,
        tone: "bg-blue-50 text-blue-700",
        note: `${onboardingMetrics.stalledCount} stalled schools`,
      },
      {
        label: "Support SLA risk",
        value: unresolvedSupport.filter((ticket) => daysBetween(ticket.updated_at) > 3)
          .length,
        tone: "bg-rose-50 text-rose-700",
        note: "Tickets older than 3 days",
      },
      {
        label: "Payment issues",
        value: payments.filter(
          (payment) => payment.status === "pending" || payment.status === "overdue"
        ).length,
        tone: "bg-amber-50 text-amber-700",
        note: "Pending or overdue accounts",
      },
      {
        label: "School queries",
        value: unresolvedSupport.length,
        tone: "bg-emerald-50 text-emerald-700",
        note: "Open and pending support tickets",
      },
    ],
    onboardingTasks,
    supportTasks,
    paymentTasks,
  };
};

export const buildFinanceMetrics = ({
  schools,
  billingLearners,
  payments,
  paymentActivities,
}: {
  schools: SchoolRecord[];
  billingLearners: BillingLearnerRecord[];
  payments: PaymentRecord[];
  paymentActivities: PaymentActivityRecord[];
}): FinanceMetrics => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);

  const termStart = getTermStart();
  const schoolPayments = getSchoolPayments({ billingLearners, payments });

  const successfulPayments = payments.filter(
    (payment) => payment.status === "up_to_date" && payment.amount_paid > 0
  );
  const collectedToday = successfulPayments
    .filter((payment) => new Date(payment.updated_at) >= todayStart)
    .reduce((sum, payment) => sum + payment.amount_paid, 0);
  const collectedThisWeek = successfulPayments
    .filter((payment) => new Date(payment.updated_at) >= weekStart)
    .reduce((sum, payment) => sum + payment.amount_paid, 0);
  const collectedThisTerm = successfulPayments
    .filter((payment) => new Date(payment.updated_at) >= termStart)
    .reduce((sum, payment) => sum + payment.amount_paid, 0);

  const totalCollections = successfulPayments.reduce(
    (sum, payment) => sum + payment.amount_paid,
    0
  );
  const outstandingBalance = payments.reduce(
    (sum, payment) =>
      sum + Math.max((payment.amount_due || 0) - (payment.amount_paid || 0), 0),
    0
  );
  const atRiskRevenue = payments
    .filter((payment) => payment.status === "pending" || payment.status === "overdue")
    .reduce((sum, payment) => sum + Math.max(payment.amount_due || 0, 0), 0);

  const projectedCashFlow =
    successfulPayments.length > 0
      ? Math.round((totalCollections / Math.max(1, successfulPayments.length)) * 12)
      : 0;

  const onTimePayments = payments.filter((payment) => payment.status === "up_to_date").length;
  const latePayments = payments.filter(
    (payment) => payment.status === "pending" || payment.status === "overdue"
  ).length;
  const totalStatusPayments = onTimePayments + latePayments;

  const schoolLookup = new Map(schools.map((school) => [school.id, school.name]));
  const schoolMetrics = Array.from(schoolPayments.entries())
    .map(([schoolId, linkedPayments]) => {
      const collected = linkedPayments.reduce(
        (sum, payment) => sum + (payment.amount_paid || 0),
        0
      );
      const outstanding = linkedPayments.reduce(
        (sum, payment) =>
          sum + Math.max((payment.amount_due || 0) - (payment.amount_paid || 0), 0),
        0
      );
      const overdueCount = linkedPayments.filter(
        (payment) => payment.status === "overdue"
      ).length;
      const risk: FinanceSchoolMetric["risk"] =
        overdueCount > 0 ? "High" : outstanding > 0 ? "Medium" : "Low";

      return {
        schoolName: schoolLookup.get(schoolId) || "Unknown school",
        collections: formatCurrency(collected),
        outstanding: formatCurrency(outstanding),
        risk,
        sortValue: collected + outstanding,
      };
    })
    .sort((left, right) => right.sortValue - left.sortValue)
    .slice(0, 6)
    .map(({ schoolName, collections, outstanding, risk }) => ({
      schoolName,
      collections,
      outstanding,
      risk,
    }));

  const issueCounts = paymentActivities.reduce<Record<string, number>>(
    (accumulator, activity) => {
      const label = extractIssueLabel(activity);
      accumulator[label] = (accumulator[label] || 0) + 1;
      return accumulator;
    },
    {}
  );

  const failureMetrics =
    Object.keys(issueCounts).length > 0
      ? Object.entries(issueCounts)
          .sort((left, right) => right[1] - left[1])
          .slice(0, 4)
          .map(([reason, count]) => ({ reason, count }))
      : [
          {
            reason: "Overdue status",
            count: payments.filter((payment) => payment.status === "overdue").length,
          },
          {
            reason: "Pending status",
            count: payments.filter((payment) => payment.status === "pending").length,
          },
        ];

  return {
    totalCollections: formatCurrency(totalCollections),
    collectedToday: formatCurrency(collectedToday),
    collectedThisWeek: formatCurrency(collectedThisWeek),
    collectedThisTerm: formatCurrency(collectedThisTerm),
    projectedCashFlow: formatCurrency(projectedCashFlow),
    atRiskRevenue: formatCurrency(atRiskRevenue),
    outstandingBalance: formatCurrency(outstandingBalance),
    onTimeRate:
      totalStatusPayments > 0 ? Math.round((onTimePayments / totalStatusPayments) * 100) : 0,
    lateRate:
      totalStatusPayments > 0 ? Math.round((latePayments / totalStatusPayments) * 100) : 0,
    topPlanLabel: getTopPlanLabel(payments),
    schoolMetrics,
    failureMetrics,
  };
};
