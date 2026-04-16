import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CircleDollarSign,
  School,
  TrendingUp,
  Users2,
} from "lucide-react";
import WorkspaceSectionTabs from "./WorkspaceSectionTabs";
import type {
  PortfolioBehaviorProfile,
  PortfolioBehavioralAnalyticsDataset,
  PortfolioBehaviorTrendPoint,
} from "../utils/reportingInsights";

interface PortfolioBehavioralAnalyticsHubProps {
  dataset: PortfolioBehavioralAnalyticsDataset;
}

type PortfolioBehaviorSectionId =
  | "overview"
  | "trend-insights"
  | "school-profiles"
  | "all";

const getHealthToneClasses = (label: PortfolioBehaviorProfile["healthLabel"]) => {
  if (label === "Healthy") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (label === "Watch") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-rose-50 text-rose-700";
};

const getRiskToneClasses = (risk: PortfolioBehaviorProfile["churnRisk"]) => {
  if (risk === "Low") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (risk === "Medium") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-rose-50 text-rose-700";
};

const getStatusLabel = (status: PortfolioBehaviorProfile["status"]) =>
  status.charAt(0).toUpperCase() + status.slice(1);

const formatVelocity = (value: number) =>
  value > 0 ? `${value.toFixed(1).replace(/\.0$/, "")} Days` : "0 Days";

const getTrendGeometry = (series: PortfolioBehaviorTrendPoint[]) => {
  const width = 640;
  const height = 250;
  const paddingX = 28;
  const paddingY = 20;
  const innerWidth = width - paddingX * 2;
  const innerHeight = height - paddingY * 2;
  const maxValue = Math.max(
    ...series.flatMap((point) => [point.value, point.baseline]),
    1
  );
  const divisor = Math.max(series.length - 1, 1);

  const currentPoints = series.map((point, index) => {
    const x = paddingX + (innerWidth / divisor) * index;
    const y = height - paddingY - (point.value / maxValue) * innerHeight;

    return {
      ...point,
      x,
      y,
    };
  });

  const baselinePoints = series.map((point, index) => {
    const x = paddingX + (innerWidth / divisor) * index;
    const y = height - paddingY - (point.baseline / maxValue) * innerHeight;

    return {
      ...point,
      x,
      y,
    };
  });

  const currentLinePath = currentPoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const baselineLinePath = baselinePoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const areaPath = [
    currentLinePath,
    `L ${currentPoints[currentPoints.length - 1]?.x || paddingX} ${height - paddingY}`,
    `L ${currentPoints[0]?.x || paddingX} ${height - paddingY}`,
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
    currentPoints,
    currentLinePath,
    baselineLinePath,
    areaPath,
    yAxisLabels,
  };
};

export default function PortfolioBehavioralAnalyticsHub({
  dataset,
}: PortfolioBehavioralAnalyticsHubProps) {
  const [activeSection, setActiveSection] =
    useState<PortfolioBehaviorSectionId>("overview");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const selectedSchool =
    dataset.schools.find((school) => school.id === selectedSchoolId) ||
    dataset.schools[0] ||
    null;
  const {
    width,
    height,
    paddingX,
    paddingY,
    currentPoints,
    currentLinePath,
    baselineLinePath,
    areaPath,
    yAxisLabels,
  } = getTrendGeometry(dataset.trend);
  const statusLabel = dataset.placeholder ? "Offline" : "Derived";
  const metricCards = [
    {
      label: "Avg Payment Velocity",
      value: formatVelocity(dataset.averageVelocityDays),
      helper: `${dataset.averageVelocityDays || 0} avg`,
      icon: TrendingUp,
      accentClass:
        "border-indigo-100/70 bg-[linear-gradient(135deg,rgba(238,242,255,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(224,231,255,0.86)_100%)]",
      iconClass: "bg-indigo-500/12 text-indigo-700",
      valueClass: "text-slate-950",
    },
    {
      label: "Healthy Schools",
      value: `${dataset.healthyCount} / ${dataset.portfolioCount}`,
      helper: `${dataset.healthyCount} healthy`,
      icon: CircleDollarSign,
      accentClass:
        "border-emerald-100/70 bg-[linear-gradient(135deg,rgba(220,252,231,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(209,250,229,0.82)_100%)]",
      iconClass: "bg-emerald-500/12 text-emerald-700",
      valueClass: "text-slate-950",
    },
    {
      label: "Churn Alerts",
      value: `${dataset.churnAlertCount} Active`,
      helper: `${dataset.churnAlertCount} priority`,
      icon: ArrowUpRight,
      accentClass:
        "border-rose-100/70 bg-[linear-gradient(135deg,rgba(255,241,242,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(254,226,226,0.84)_100%)]",
      iconClass: "bg-rose-500/12 text-rose-700",
      valueClass: "text-slate-950",
    },
    {
      label: "Avg Health Score",
      value: `${dataset.averageHealthScore} / 100`,
      helper: "Portfolio health",
      icon: Users2,
      accentClass:
        "border-amber-100/70 bg-[linear-gradient(135deg,rgba(255,247,237,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(254,249,195,0.84)_100%)]",
      iconClass: "bg-amber-500/12 text-amber-700",
      valueClass: "text-slate-950",
    },
  ];
  const sections = [
    {
      id: "overview",
      label: "Overview",
      description: "Summary",
      icon: Activity,
    },
    {
      id: "trend-insights",
      label: "Trend & Insights",
      description: "Trend",
      icon: TrendingUp,
    },
    {
      id: "school-profiles",
      label: "School Profiles",
      description: "Schools",
      icon: School,
    },
    {
      id: "all",
      label: "All Sections",
      description: "Everything",
      icon: ArrowUpRight,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <section className="surface-card relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-[-10%] top-[-18%] h-48 w-48 rounded-full bg-indigo-200/35 blur-3xl" />
          <div className="absolute right-[-8%] top-[18%] h-40 w-40 rounded-full bg-emerald-200/30 blur-3xl" />
        </div>

        <div className="relative">
          <div className="section-intro gap-6">
            <div>
              <span className="eyebrow-label">Behavioral Intelligence</span>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-semibold tracking-tight text-slate-950 md:text-[2rem]">
                  Portfolio behavioral analytics
                </h2>
                <span className="rounded-full border border-amber-200/80 bg-amber-50/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700">
                  {statusLabel}
                </span>
              </div>
              <p className="mt-3 max-w-3xl text-base text-slate-500">
                {dataset.placeholder
                  ? "Waiting for more portfolio data."
                  : "Health, velocity, and churn across schools."}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <span className="rounded-[18px] border border-slate-200/80 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm">
                Health Avg: {dataset.averageHealthScore}
              </span>
              <span className="rounded-[18px] border border-slate-200/80 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm">
                {dataset.portfolioCount} institutions
              </span>
            </div>
          </div>

          {dataset.placeholder ? (
            <p className="mt-3 text-sm font-medium text-amber-700">
              Showing placeholder analytics.
            </p>
          ) : null}
        </div>
      </section>

      <WorkspaceSectionTabs
        eyebrowLabel="Analytics Sections"
        title="Focus the analytics page"
        description="Jump between summary, trend, and schools."
        sections={[...sections]}
        activeSection={activeSection}
        onChange={(sectionId) =>
          setActiveSection(sectionId as PortfolioBehaviorSectionId)
        }
      />

      {(activeSection === "overview" || activeSection === "all") && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metricCards.map((metric) => {
            const Icon = metric.icon;

            return (
              <article
                key={metric.label}
                className={`rounded-[26px] border p-5 shadow-[0_24px_50px_-36px_rgba(15,23,42,0.24)] ${metric.accentClass}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${metric.iconClass}`}>
                    <Icon size={20} />
                  </div>
                  <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-500 shadow-sm">
                    {metric.helper}
                  </span>
                </div>
                <p className="mt-5 text-sm font-medium text-slate-500">{metric.label}</p>
                <p className={`mt-3 text-[2rem] font-semibold leading-none tracking-tight ${metric.valueClass}`}>
                  {metric.value}
                </p>
              </article>
            );
          })}
        </section>
      )}

      {(activeSection === "trend-insights" || activeSection === "all") && (
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.8fr)]">
          <div className="surface-card p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h3 className="text-xl font-semibold tracking-tight text-slate-950">
                Payment velocity trend
              </h3>
              <p className="mt-2 text-sm text-slate-500">Days to payment vs baseline.</p>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-indigo-500" />
                Current
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-slate-300" />
                Baseline ({dataset.trend[0]?.baseline || 0} days)
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
            <div className="hidden md:flex md:h-[250px] md:flex-col md:justify-between md:pb-5">
              {yAxisLabels.map((label) => (
                <span key={label} className="text-xs text-slate-400">
                  {label}
                </span>
              ))}
            </div>

            <div>
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-[250px] w-full"
                role="img"
                aria-label="Payment velocity trend chart"
              >
                <defs>
                  <linearGradient id="behavior-line-fill" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#4f46e5" />
                  </linearGradient>
                  <linearGradient id="behavior-area-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="rgba(99,102,241,0.28)" />
                    <stop offset="100%" stopColor="rgba(99,102,241,0.02)" />
                  </linearGradient>
                </defs>

                {yAxisLabels.map((_, index) => {
                  const y = paddingY + ((height - paddingY * 2) / 3) * index;

                  return (
                    <line
                      key={`behavior-grid-${index}`}
                      x1={paddingX}
                      x2={width - paddingX}
                      y1={y}
                      y2={y}
                      stroke="rgba(148,163,184,0.18)"
                      strokeDasharray="5 7"
                    />
                  );
                })}

                {currentPoints.map((point) => (
                  <line
                    key={`behavior-column-${point.label}`}
                    x1={point.x}
                    x2={point.x}
                    y1={paddingY}
                    y2={height - paddingY}
                    stroke="rgba(148,163,184,0.12)"
                    strokeDasharray="4 7"
                  />
                ))}

                <path
                  d={areaPath}
                  fill="url(#behavior-area-fill)"
                  stroke="none"
                />
                <path
                  d={baselineLinePath}
                  fill="none"
                  stroke="rgba(203,213,225,0.95)"
                  strokeDasharray="6 8"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d={currentLinePath}
                  fill="none"
                  stroke="url(#behavior-line-fill)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {currentPoints.map((point) => (
                  <g key={point.label}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="6"
                      fill="#ffffff"
                      stroke="#6366f1"
                      strokeWidth="3"
                    />
                  </g>
                ))}
              </svg>

              <div className="mt-3 grid grid-cols-7 gap-2 text-center text-sm text-slate-500">
                {dataset.trend.map((point) => (
                  <span key={point.label}>{point.label}</span>
                ))}
              </div>
            </div>
          </div>
          </div>

          <div className="space-y-6">
            <section className="relative overflow-hidden rounded-[28px] border border-slate-900/80 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.24),transparent_28%),linear-gradient(145deg,#111827_0%,#172554_54%,#0f172a_100%)] p-6 text-white shadow-[0_28px_60px_-40px_rgba(15,23,42,0.9)]">
              <div className="absolute right-0 top-0 h-40 w-40 bg-indigo-400/12 blur-3xl" />
              <div className="relative">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/8 text-indigo-200">
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <p className="text-lg font-semibold tracking-tight">AI Portfolio Insights</p>
                    <p className="mt-1 text-sm text-slate-300">From portfolio signals.</p>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {dataset.insights.map((insight) => (
                    <div
                      key={insight.id}
                      className="rounded-[20px] border border-white/10 bg-white/6 px-4 py-4 backdrop-blur"
                    >
                      <p className="text-sm font-semibold text-white">{insight.title}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-300">
                        {insight.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </section>
      )}

      {(activeSection === "school-profiles" || activeSection === "all") && (
        <section className="grid gap-6 xl:grid-cols-[minmax(320px,0.72fr)_minmax(0,1.28fr)]">
          <section className="surface-card p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <School size={20} />
              </div>
              <div>
                <span className="eyebrow-label">Selected School</span>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                  School profile
                </h3>
              </div>
            </div>

            {selectedSchool ? (
              <div className="mt-5 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {selectedSchool.schoolName}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getHealthToneClasses(selectedSchool.healthLabel)}`}>
                    {selectedSchool.healthLabel}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getRiskToneClasses(selectedSchool.churnRisk)}`}>
                    {selectedSchool.churnRisk} churn risk
                  </span>
                </div>

                <p className="text-sm leading-7 text-slate-500">
                  {selectedSchool.summary}
                </p>

                <div className="surface-panel p-4">
                  <p className="eyebrow-label">Health score</p>
                  <p className="mt-3 text-3xl font-semibold text-slate-950">
                    {selectedSchool.healthScore} / 100
                  </p>
                  <div className="mt-4 h-2 rounded-full bg-slate-200/80">
                    <div
                      className="h-2 rounded-full bg-slate-900"
                      style={{ width: `${selectedSchool.healthScore}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <InsightStat
                    label="Velocity"
                    value={formatVelocity(selectedSchool.paymentVelocityDays)}
                  />
                  <InsightStat
                    label="Learners"
                    value={selectedSchool.learnerCount.toLocaleString()}
                  />
                  <InsightStat
                    label="Open support"
                    value={selectedSchool.openSupportCount.toString()}
                  />
                  <InsightStat
                    label="Payment records"
                    value={selectedSchool.paymentRecordCount.toString()}
                  />
                </div>
              </div>
            ) : (
              <div className="surface-panel mt-5 border-dashed px-4 py-10 text-center text-sm text-slate-500">
                Select a school to view its profile.
              </div>
            )}
          </section>

          <section className="surface-card overflow-hidden p-0">
        <div className="border-b border-slate-200/70 px-6 py-6">
          <span className="eyebrow-label">Portfolio Watchlist</span>
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
            School table
          </h3>
          <p className="mt-2 text-sm text-slate-500">Select a school for details.</p>
        </div>

        {dataset.schools.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            School profiles will appear here when data is available.
          </div>
        ) : (
          <div className="divide-y divide-slate-200/70">
            {dataset.schools.map((school) => {
              const isSelected = selectedSchool?.id === school.id;

              return (
                <button
                  key={school.id}
                  type="button"
                  onClick={() => setSelectedSchoolId(school.id)}
                  className={`grid w-full grid-cols-1 gap-4 px-6 py-5 text-left transition sm:grid-cols-[minmax(0,1.2fr)_0.8fr_0.8fr_0.8fr_auto] ${
                    isSelected ? "bg-slate-50/90" : "hover:bg-slate-50/65"
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {school.schoolName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {getStatusLabel(school.status)} status • {school.learnerCount} learners
                    </p>
                  </div>
                  <div className="text-sm text-slate-600">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                      Health
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {school.healthScore} / 100
                    </p>
                  </div>
                  <div className="text-sm text-slate-600">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                      Velocity
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {formatVelocity(school.paymentVelocityDays)}
                    </p>
                  </div>
                  <div className="text-sm text-slate-600">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                      Support
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {school.openSupportCount} open
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getHealthToneClasses(school.healthLabel)}`}>
                      {school.healthLabel}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getRiskToneClasses(school.churnRisk)}`}>
                      {school.churnRisk} risk
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
          </section>
        </section>
      )}
    </div>
  );
}

function InsightStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="surface-panel p-4">
      <p className="eyebrow-label">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}
