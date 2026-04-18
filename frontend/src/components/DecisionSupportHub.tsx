import { useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  CircleDollarSign,
  ShieldAlert,
  X,
} from "lucide-react";
import { formatCurrency } from "../utils/dashboardMetrics";
import WorkspaceSectionTabs from "./WorkspaceSectionTabs";
import type {
  DecisionSupportAnalysisItem,
  DecisionSupportCase,
} from "../utils/reportingInsights";

interface DecisionSupportHubProps {
  cases: DecisionSupportCase[];
  onBackToDashboard?: () => void;
}

type DecisionSupportSectionId = "overview" | "scenario-queue" | "all";

const getRiskChipClasses = (risk: DecisionSupportCase["riskAssessment"]) => {
  if (risk === "GREEN") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (risk === "AMBER") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-rose-50 text-rose-700";
};

const getConfidenceRingStroke = (
  risk: DecisionSupportCase["riskAssessment"]
) => {
  if (risk === "GREEN") {
    return "#22c55e";
  }

  if (risk === "AMBER") {
    return "#f59e0b";
  }

  return "#f43f5e";
};

const getAnalysisToneClasses = (tone: DecisionSupportAnalysisItem["tone"]) => {
  if (tone === "positive") {
    return {
      badge: "bg-emerald-500",
      panel: "border-emerald-100 bg-emerald-50/60",
    };
  }

  if (tone === "warning") {
    return {
      badge: "bg-amber-500",
      panel: "border-amber-100 bg-amber-50/60",
    };
  }

  return {
    badge: "bg-rose-500",
    panel: "border-rose-100 bg-rose-50/60",
  };
};

export default function DecisionSupportHub({
  cases,
  onBackToDashboard,
}: DecisionSupportHubProps) {
  const [activeSection, setActiveSection] =
    useState<DecisionSupportSectionId>("overview");
  const [selectedCase, setSelectedCase] = useState<DecisionSupportCase | null>(null);
  const redRiskCount = cases.filter((entry) => entry.riskAssessment === "RED").length;
  const averageConfidence =
    cases.length > 0
      ? Math.round(
          cases.reduce((sum, entry) => sum + entry.confidenceScore, 0) / cases.length
        )
      : 0;

  useEffect(() => {
    if (!selectedCase) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedCase(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCase]);

  const sections = [
    {
      id: "overview",
      label: "Overview",
      description: "Summary",
      icon: Activity,
    },
    {
      id: "scenario-queue",
      label: "Scenario Queue",
      description: "Queue",
      icon: ShieldAlert,
    },
    {
      id: "all",
      label: "All Sections",
      description: "Everything",
      icon: ArrowUpRight,
    },
  ] as const;

  return (
    <>
      <div className="space-y-6">
        <section className="surface-card p-6 md:p-8">
          <div className="space-y-5">
            {onBackToDashboard ? (
              <button
                type="button"
                onClick={onBackToDashboard}
                className="inline-flex items-center gap-2 rounded-[18px] border border-slate-200/80 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-900"
              >
                <ArrowLeft size={16} />
                Back to dashboard
              </button>
            ) : null}

            <div className="section-intro gap-6">
              <div>
                <span className="eyebrow-label">Reporting & Insights</span>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                  Decision support
                </h2>
                <p className="mt-3 section-copy">Affordability and risk.</p>
              </div>

              <div className="flex flex-wrap gap-3">
                <span className="surface-chip">{cases.length} scenarios</span>
                <span className="surface-chip">{averageConfidence}% avg confidence</span>
                <span className="surface-chip">{redRiskCount} red risk</span>
              </div>
            </div>
          </div>
        </section>

        <WorkspaceSectionTabs
          eyebrowLabel="Decision Sections"
          title="Focus the decision page"
          description="Jump between summary and queue."
          sections={[...sections]}
          activeSection={activeSection}
          onChange={(sectionId) =>
            setActiveSection(sectionId as DecisionSupportSectionId)
          }
        />

        {(activeSection === "overview" || activeSection === "all") && (
          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SummaryCard
              label="Open scenarios"
              value={cases.length.toString()}
              note="Current cases."
              icon={ShieldAlert}
            />
            <SummaryCard
              label="Average confidence"
              value={`${averageConfidence}%`}
              note="Proxy confidence."
              icon={CheckCircle2}
            />
            <SummaryCard
              label="High-risk scenarios"
              value={redRiskCount.toString()}
              note="Needs review."
              icon={CircleDollarSign}
            />
          </section>
        )}

        {(activeSection === "scenario-queue" || activeSection === "all") && (
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {cases.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedCase(entry)}
                className="surface-card p-6 text-left transition hover:-translate-y-0.5 hover:shadow-[0_30px_55px_-40px_rgba(15,23,42,0.35)]"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getRiskChipClasses(entry.riskAssessment)}`}>
                        {entry.riskAssessment}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                        {entry.confidenceScore}% confidence
                      </span>
                    </div>
                    <h3 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                      {entry.applicantName}
                    </h3>
                    <p className="mt-2 text-sm text-slate-500">{entry.subtitle}</p>
                  </div>

                  <div className="text-left md:text-right">
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                      Created
                    </p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {entry.createdLabel}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <MiniMetric
                    label="Monthly income"
                    value={formatCurrency(entry.monthlyIncomeEstimate)}
                  />
                  <MiniMetric
                    label="Disposable income"
                    value={formatCurrency(entry.disposableIncome)}
                  />
                  <MiniMetric
                    label="Fee vs income"
                    value={`${entry.feeVsIncomePercent}%`}
                  />
                  <MiniMetric label="Risk" value={entry.confidenceLabel} />
                </div>

                <p className="mt-5 text-sm leading-7 text-slate-500">{entry.summary}</p>

                <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  Open results
                  <ArrowUpRight size={16} />
                </div>
              </button>
            ))}
          </section>
        )}
      </div>

      {selectedCase ? (
        <DecisionSupportModal
          entry={selectedCase}
          onClose={() => setSelectedCase(null)}
        />
      ) : null}
    </>
  );
}

function SummaryCard({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof ShieldAlert;
}) {
  return (
    <article className="surface-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          <Icon size={20} />
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-500">
          Proxy
        </span>
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-[2rem] font-semibold leading-none tracking-tight text-slate-950">
        {value}
      </p>
      <p className="mt-4 text-sm leading-6 text-slate-500">{note}</p>
    </article>
  );
}

function MiniMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="surface-panel p-4">
      <p className="eyebrow-label">{label}</p>
      <p className="mt-2 text-base font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function DecisionSupportModal({
  entry,
  onClose,
}: {
  entry: DecisionSupportCase;
  onClose: () => void;
}) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (entry.confidenceScore / 100) * circumference;
  const ringStroke = getConfidenceRingStroke(entry.riskAssessment);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/40 px-4 py-6 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Decision support for ${entry.applicantName}`}
    >
      <div className="mx-auto max-h-full max-w-5xl overflow-y-auto">
        <div className="surface-card overflow-hidden">
          <div className="border-b border-slate-200/70 px-6 py-6 md:px-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="eyebrow-label">Decision Support</span>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                  {entry.applicantName}
                </h3>
                <p className="mt-2 text-sm text-slate-500">{entry.subtitle}</p>
                <p className="mt-3 text-sm font-medium text-rose-500">
                  Proxy scenario. Not verified household data.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-slate-500 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-900"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="bg-slate-50/75 px-6 py-6 md:px-8">
            <section className="relative overflow-hidden rounded-[30px] border border-slate-900/80 bg-[radial-gradient(circle_at_top,rgba(79,70,229,0.24),transparent_28%),linear-gradient(145deg,#160b58_0%,#1b0e6b_48%,#0f172a_100%)] p-6 text-white shadow-[0_28px_60px_-40px_rgba(15,23,42,0.9)] md:p-8">
              <div className="absolute right-0 top-0 h-44 w-44 bg-indigo-300/12 blur-3xl" />
              <div className="relative">
                <h4 className="text-2xl font-semibold tracking-tight">Results</h4>

                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
                  <div className="space-y-5">
                    <ResultMetric
                      icon={CircleDollarSign}
                      value={formatCurrency(entry.monthlyIncomeEstimate)}
                      label="Monthly Income Estimate"
                      chip="+5.2%"
                      chipClass="bg-emerald-500/18 text-emerald-200"
                    />
                    <ResultMetric
                      icon={CheckCircle2}
                      value={formatCurrency(entry.disposableIncome)}
                      label="Disposable Income"
                      chip={entry.confidenceLabel}
                      chipClass="bg-white/10 text-slate-200"
                    />
                  </div>

                  <div className="flex flex-col items-center justify-center">
                    <div className="relative h-44 w-44">
                      <svg viewBox="0 0 160 160" className="h-full w-full">
                        <circle
                          cx="80"
                          cy="80"
                          r={radius}
                          fill="none"
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="16"
                        />
                        <circle
                          cx="80"
                          cy="80"
                          r={radius}
                          fill="none"
                          stroke={ringStroke}
                          strokeWidth="16"
                          strokeLinecap="round"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          transform="rotate(-90 80 80)"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[3.4rem] font-semibold leading-none">
                          {entry.confidenceScore}
                        </span>
                        <span className="mt-1 text-base text-slate-300">Confidence %</span>
                      </div>
                    </div>
                    <span className="mt-4 rounded-full bg-emerald-500/18 px-5 py-2 text-sm font-semibold text-emerald-200">
                      {entry.confidenceLabel}
                    </span>
                  </div>

                  <div className="space-y-5">
                    <ResultMetric
                      icon={ArrowUpRight}
                      value={`${entry.feeVsIncomePercent}%`}
                      label="Fee vs Income"
                      chip={
                        entry.riskAssessment === "RED"
                          ? "High Risk"
                          : entry.riskAssessment === "AMBER"
                          ? "Review"
                          : "Low Risk"
                      }
                      chipClass={
                        entry.riskAssessment === "RED"
                          ? "bg-rose-500/18 text-rose-200"
                          : entry.riskAssessment === "AMBER"
                          ? "bg-amber-500/18 text-amber-100"
                          : "bg-emerald-500/18 text-emerald-200"
                      }
                    />
                    <ResultMetric
                      icon={ShieldAlert}
                      value={entry.riskAssessment}
                      label="Risk Assessment"
                    />
                  </div>
                </div>

                <p className="mt-8 max-w-3xl text-sm leading-7 text-slate-300">
                  {entry.summary}
                </p>
              </div>
            </section>

            <section className="mt-8">
              <h4 className="text-2xl font-semibold tracking-tight text-slate-950">
                Decision analysis
              </h4>
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {entry.analysis.map((item, index) => {
                  const toneClasses = getAnalysisToneClasses(item.tone);

                  return (
                    <article
                      key={item.id}
                      className={`rounded-[24px] border p-5 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.22)] ${toneClasses.panel}`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-semibold text-white ${toneClasses.badge}`}>
                          {index + 1}
                        </div>
                        <p className="pt-1 text-lg font-medium leading-8 text-slate-900">
                          {item.title}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="mt-8">
              <h4 className="text-2xl font-semibold tracking-tight text-slate-950">
                Additional metrics
              </h4>
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                {entry.additionalMetrics.map((metric) => (
                  <article key={metric.label} className="surface-card p-5">
                    <p className="eyebrow-label">{metric.label}</p>
                    <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                      {metric.value}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-slate-500">
                      {metric.note}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultMetric({
  icon: Icon,
  value,
  label,
  chip,
  chipClass,
}: {
  icon: typeof ShieldAlert;
  value: string;
  label: string;
  chip?: string;
  chipClass?: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-slate-200">
        <Icon size={22} />
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[2rem] font-semibold leading-none">{value}</p>
          {chip ? (
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${chipClass || "bg-white/10 text-slate-200"}`}>
              {chip}
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-xl text-slate-300">{label}</p>
      </div>
    </div>
  );
}
