import {
  ArrowUpRight,
  CheckCircle2,
  CircleDollarSign,
  Headphones,
  School,
  TrendingUp,
  Users2,
} from "lucide-react";
import type {
  BillingLearnerRecord,
  SchoolRecord,
  SupportTicketStatistics,
} from "../utils/api";
import type {
  CollectionActivityMetrics,
  OnboardingMetrics,
} from "../utils/dashboardMetrics";

interface PortfolioAnalyticsSectionProps {
  schools: SchoolRecord[];
  billingLearners: BillingLearnerRecord[];
  onboardingMetrics: OnboardingMetrics;
  collectionActivity: CollectionActivityMetrics;
  supportTicketStats: SupportTicketStatistics | null;
}

interface MonthlySeriesPoint {
  label: string;
  count: number;
}

const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "short" });

const buildMonthlySchoolSeries = (
  schools: SchoolRecord[],
  monthCount = 6
): MonthlySeriesPoint[] => {
  const now = new Date();
  const buckets = Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (monthCount - 1 - index), 1);

    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: monthFormatter.format(date),
      count: 0,
    };
  });

  const seriesByMonth = new Map(
    buckets.map((bucket) => [bucket.key, { label: bucket.label, count: bucket.count }])
  );

  schools.forEach((school) => {
    const createdAt = new Date(school.created_at);

    if (Number.isNaN(createdAt.getTime())) {
      return;
    }

    const bucket = seriesByMonth.get(
      `${createdAt.getFullYear()}-${createdAt.getMonth()}`
    );

    if (bucket) {
      bucket.count += 1;
    }
  });

  return buckets.map((bucket) => seriesByMonth.get(bucket.key) || {
    label: bucket.label,
    count: 0,
  });
};

const getTrendGeometry = (series: MonthlySeriesPoint[]) => {
  const width = 640;
  const height = 248;
  const paddingX = 28;
  const paddingY = 20;
  const innerWidth = width - paddingX * 2;
  const innerHeight = height - paddingY * 2;
  const maxValue = Math.max(...series.map((point) => point.count), 1);
  const divisor = Math.max(series.length - 1, 1);

  const points = series.map((point, index) => {
    const x = paddingX + (innerWidth / divisor) * index;
    const y =
      height - paddingY - (point.count / maxValue) * innerHeight;

    return {
      ...point,
      x,
      y,
    };
  });

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const lastPoint = points[points.length - 1];
  const firstPoint = points[0];
  const areaPath = [
    linePath,
    `L ${lastPoint?.x || paddingX} ${height - paddingY}`,
    `L ${firstPoint?.x || paddingX} ${height - paddingY}`,
    "Z",
  ].join(" ");
  const yAxisLabels = Array.from({ length: 4 }, (_, index) =>
    Math.round(maxValue - (maxValue / 3) * index)
  );

  return {
    width,
    height,
    paddingX,
    paddingY,
    linePath,
    areaPath,
    points,
    yAxisLabels,
  };
};

const formatPercentage = (value: number) => `${Math.round(value)}%`;

export default function PortfolioAnalyticsSection({
  schools,
  billingLearners,
  onboardingMetrics,
  collectionActivity,
  supportTicketStats,
}: PortfolioAnalyticsSectionProps) {
  const totalSchoolsCount = schools.length;
  const activeSchoolsCount = schools.filter((school) => school.status === "active").length;
  const trialSchoolsCount = schools.filter((school) => school.status === "trial").length;
  const suspendedSchoolsCount = schools.filter(
    (school) => school.status === "suspended"
  ).length;
  const learnerLinkedSchoolCount = new Set(
    billingLearners.map((learner) => learner.school_id)
  ).size;
  const linkedCoverageRate =
    totalSchoolsCount > 0
      ? (learnerLinkedSchoolCount / totalSchoolsCount) * 100
      : 0;
  const activeSchoolRate =
    totalSchoolsCount > 0 ? (activeSchoolsCount / totalSchoolsCount) * 100 : 0;
  const onboardingCompletionRate =
    totalSchoolsCount > 0
      ? (onboardingMetrics.completedCount / totalSchoolsCount) * 100
      : 0;
  const stalledPipelineRate =
    onboardingMetrics.pipelineCount > 0
      ? (onboardingMetrics.stalledCount / onboardingMetrics.pipelineCount) * 100
      : 0;
  const resolvedTicketCount =
    (supportTicketStats?.resolved_count || 0) +
    (supportTicketStats?.closed_count || 0);
  const resolutionRate =
    (supportTicketStats?.total_tickets || 0) > 0
      ? (resolvedTicketCount / (supportTicketStats?.total_tickets || 1)) * 100
      : 0;

  const monthlySeries = buildMonthlySchoolSeries(schools);
  const { width, height, paddingX, paddingY, linePath, areaPath, points, yAxisLabels } =
    getTrendGeometry(monthlySeries);
  const totalIntake = monthlySeries.reduce((sum, month) => sum + month.count, 0);
  const averageMonthlyIntake =
    monthlySeries.length > 0 ? (totalIntake / monthlySeries.length).toFixed(1) : "0.0";
  const peakMonth = monthlySeries.reduce(
    (currentPeak, month) => (month.count > currentPeak.count ? month : currentPeak),
    monthlySeries[0] || { label: "N/A", count: 0 }
  );
  const lifecycleBars = [
    {
      label: "Trial",
      value: trialSchoolsCount,
      note: `${formatPercentage(
        totalSchoolsCount > 0 ? (trialSchoolsCount / totalSchoolsCount) * 100 : 0
      )} of portfolio`,
      colorClass:
        "from-sky-300 via-cyan-300 to-blue-500 shadow-[0_14px_30px_-22px_rgba(59,130,246,0.9)]",
      chipClass: "bg-sky-50 text-sky-700",
    },
    {
      label: "Active",
      value: activeSchoolsCount,
      note: `${formatPercentage(activeSchoolRate)} of portfolio`,
      colorClass:
        "from-emerald-300 via-teal-300 to-emerald-500 shadow-[0_14px_30px_-22px_rgba(16,185,129,0.9)]",
      chipClass: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Linked",
      value: learnerLinkedSchoolCount,
      note: `${formatPercentage(linkedCoverageRate)} learner coverage`,
      colorClass:
        "from-violet-300 via-fuchsia-300 to-violet-500 shadow-[0_14px_30px_-22px_rgba(139,92,246,0.9)]",
      chipClass: "bg-violet-50 text-violet-700",
    },
    {
      label: "Suspended",
      value: suspendedSchoolsCount,
      note: `${suspendedSchoolsCount} need review`,
      colorClass:
        "from-amber-300 via-orange-300 to-amber-500 shadow-[0_14px_30px_-22px_rgba(245,158,11,0.9)]",
      chipClass: "bg-amber-50 text-amber-700",
    },
  ];
  const lifecycleMaxValue = Math.max(...lifecycleBars.map((bar) => bar.value), 1);
  const summaryCards = [
    {
      label: "Tracked schools",
      value: totalSchoolsCount.toLocaleString(),
      helper: `${trialSchoolsCount} in trial right now`,
      icon: School,
      accentClass:
        "border-sky-100/70 bg-[linear-gradient(135deg,rgba(224,242,254,0.96)_0%,rgba(255,255,255,0.92)_56%,rgba(219,234,254,0.82)_100%)]",
      iconClass: "bg-sky-500/12 text-sky-700",
    },
    {
      label: "Onboarding complete",
      value: onboardingMetrics.completedCount.toLocaleString(),
      helper: `${onboardingMetrics.completedWindowCount} went live in 30 days`,
      icon: CheckCircle2,
      accentClass:
        "border-emerald-100/70 bg-[linear-gradient(135deg,rgba(220,252,231,0.96)_0%,rgba(255,255,255,0.92)_56%,rgba(209,250,229,0.78)_100%)]",
      iconClass: "bg-emerald-500/12 text-emerald-700",
    },
    {
      label: "Learner-linked schools",
      value: learnerLinkedSchoolCount.toLocaleString(),
      helper: `${billingLearners.length.toLocaleString()} billing learners in scope`,
      icon: Users2,
      accentClass:
        "border-violet-100/70 bg-[linear-gradient(135deg,rgba(243,232,255,0.96)_0%,rgba(255,255,255,0.92)_56%,rgba(237,233,254,0.82)_100%)]",
      iconClass: "bg-violet-500/12 text-violet-700",
    },
    {
      label: "Collections this month",
      value: collectionActivity.monthTotalLabel,
      helper: `${collectionActivity.successRate}% success across current payment activity`,
      icon: CircleDollarSign,
      accentClass:
        "border-amber-100/70 bg-[linear-gradient(135deg,rgba(255,247,237,0.98)_0%,rgba(255,255,255,0.92)_56%,rgba(254,249,195,0.82)_100%)]",
      iconClass: "bg-amber-500/12 text-amber-700",
    },
  ];
  const signalCards = [
    {
      label: "Portfolio live",
      value: formatPercentage(onboardingCompletionRate),
      note: `${onboardingMetrics.completedCount} of ${totalSchoolsCount} schools`,
      icon: TrendingUp,
    },
    {
      label: "Pipeline risk",
      value: formatPercentage(stalledPipelineRate),
      note: `${onboardingMetrics.stalledCount} stalled trials`,
      icon: ArrowUpRight,
    },
    {
      label: "Learner coverage",
      value: formatPercentage(linkedCoverageRate),
      note: `${learnerLinkedSchoolCount} linked schools`,
      icon: Users2,
    },
    {
      label: "Support resolution",
      value: formatPercentage(resolutionRate),
      note: `${resolvedTicketCount} resolved or closed`,
      icon: Headphones,
    },
  ];

  return (
    <section className="surface-card relative overflow-hidden p-6 md:p-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-10%] top-[-18%] h-48 w-48 rounded-full bg-sky-200/40 blur-3xl" />
        <div className="absolute right-[-8%] top-[12%] h-44 w-44 rounded-full bg-emerald-200/35 blur-3xl" />
        <div className="absolute bottom-[-18%] left-[28%] h-40 w-40 rounded-full bg-violet-200/30 blur-3xl" />
      </div>

      <div className="relative">
        <div className="section-intro">
          <div>
            <span className="eyebrow-label">Growth Intelligence</span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 md:text-[2rem]">
              Portfolio analytics, reworked for the current dashboard
            </h2>
            <p className="mt-3 section-copy">
              A more visual read on onboarding momentum, school mix, learner
              coverage, and live operational health.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="surface-chip">Live workspace data</span>
            <span className="surface-chip">6-month intake view</span>
            <span className="surface-chip">Management-ready signals</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <article
                key={card.label}
                className={`rounded-[26px] border p-5 shadow-[0_24px_50px_-36px_rgba(15,23,42,0.26)] backdrop-blur-md ${card.accentClass}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.iconClass}`}>
                    <Icon size={20} />
                  </div>
                  <span className="rounded-full bg-white/75 px-3 py-1 text-[11px] font-semibold text-slate-500 shadow-sm">
                    Live
                  </span>
                </div>
                <p className="mt-5 text-sm font-medium text-slate-500">{card.label}</p>
                <p className="mt-3 text-[2.15rem] font-semibold leading-none tracking-tight text-slate-950">
                  {card.value}
                </p>
                <p className="mt-4 text-sm leading-6 text-slate-500">{card.helper}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.9fr)]">
          <div className="relative overflow-hidden rounded-[30px] border border-slate-900/80 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.2),transparent_26%),linear-gradient(145deg,#0f172a_0%,#162338_48%,#0f172a_100%)] p-6 text-white shadow-[0_28px_60px_-40px_rgba(15,23,42,0.9)]">
            <div className="absolute right-0 top-0 h-44 w-44 bg-cyan-300/12 blur-3xl" />
            <div className="relative">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300/70">
                    Trendline
                  </span>
                  <h3 className="mt-3 text-xl font-semibold tracking-tight">
                    School intake over the last 6 months
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                    A lightweight trend view inspired by the reference layout,
                    but styled for the current management console.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[22px] border border-white/10 bg-white/6 px-4 py-4 backdrop-blur">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Peak month
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-white">
                      {peakMonth.count}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">{peakMonth.label}</p>
                  </div>
                  <div className="rounded-[22px] border border-white/10 bg-white/6 px-4 py-4 backdrop-blur">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Average / month
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-white">
                      {averageMonthlyIntake}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">new schools added</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
                <div className="hidden md:flex md:h-[248px] md:flex-col md:justify-between md:pb-5">
                  {yAxisLabels.map((label) => (
                    <span key={label} className="text-xs text-slate-400">
                      {label}
                    </span>
                  ))}
                </div>

                <div>
                  <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="h-[248px] w-full"
                    role="img"
                    aria-label="School intake trend chart"
                  >
                    <defs>
                      <linearGradient id="portfolio-area-fill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="rgba(125, 211, 252, 0.48)" />
                        <stop offset="100%" stopColor="rgba(125, 211, 252, 0.02)" />
                      </linearGradient>
                      <linearGradient id="portfolio-line-stroke" x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0%" stopColor="#7dd3fc" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                    </defs>

                    {yAxisLabels.map((_, index) => {
                      const y = paddingY + ((height - paddingY * 2) / 3) * index;

                      return (
                        <line
                          key={`grid-${index}`}
                          x1={paddingX}
                          x2={width - paddingX}
                          y1={y}
                          y2={y}
                          stroke="rgba(148, 163, 184, 0.2)"
                          strokeDasharray="5 7"
                        />
                      );
                    })}

                    {points.map((point) => (
                      <line
                        key={`column-${point.label}`}
                        x1={point.x}
                        x2={point.x}
                        y1={paddingY}
                        y2={height - paddingY}
                        stroke="rgba(148, 163, 184, 0.08)"
                      />
                    ))}

                    <path d={areaPath} fill="url(#portfolio-area-fill)" />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="url(#portfolio-line-stroke)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {points.map((point) => (
                      <g key={`point-${point.label}`}>
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="7"
                          fill="#0f172a"
                          stroke="#7dd3fc"
                          strokeWidth="3"
                        />
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="18"
                          fill="rgba(125, 211, 252, 0.08)"
                        />
                      </g>
                    ))}
                  </svg>

                  <div className="mt-4 grid grid-cols-6 gap-2">
                    {monthlySeries.map((point) => (
                      <div
                        key={point.label}
                        className="rounded-2xl border border-white/8 bg-white/6 px-3 py-3 text-center backdrop-blur"
                      >
                        <p className="text-sm font-semibold text-white">{point.count}</p>
                        <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                          {point.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="surface-panel p-5 md:p-6">
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                  <span className="eyebrow-label">Composition</span>
                  <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                    Portfolio lifecycle mix
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    A modern replacement for the old funnel-style panel using
                    the operating states this workspace already tracks.
                  </p>
                </div>
                <span className="surface-chip">{totalSchoolsCount} total schools</span>
              </div>

              <div className="mt-6 grid h-[250px] grid-cols-4 items-end gap-3">
                {lifecycleBars.map((bar) => (
                  <div key={bar.label} className="flex h-full flex-col justify-end">
                    <div className="flex-1 rounded-[22px] border border-slate-200/70 bg-white/85 p-3">
                      <div className="flex h-full items-end">
                        <div
                          className={`w-full rounded-[18px] bg-gradient-to-t ${bar.colorClass}`}
                          style={{
                            height: `${
                              bar.value > 0
                                ? Math.max((bar.value / lifecycleMaxValue) * 100, 10)
                                : 4
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="mt-3 text-center">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${bar.chipClass}`}>
                        {bar.label}
                      </span>
                      <p className="mt-2 text-xl font-semibold text-slate-950">
                        {bar.value.toLocaleString()}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {bar.note}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {signalCards.map((signal) => {
                const Icon = signal.icon;

                return (
                  <div key={signal.label} className="surface-card p-4 md:p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-[0_12px_30px_-20px_rgba(15,23,42,0.9)]">
                        <Icon size={18} />
                      </div>
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                        Signal
                      </span>
                    </div>
                    <p className="mt-4 text-sm font-medium text-slate-500">{signal.label}</p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                      {signal.value}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-500">{signal.note}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
