import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BrainCircuit,
  CheckCheck,
  Clock3,
  RotateCcw,
  School,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import type { AiPortfolioForecastContext } from "../utils/api";
import type {
  AiRecommendationPlaybook,
  AiRecommendationSchool,
  AiRecommendationsDataset,
} from "../utils/reportingInsights";
import AiForecastPanel from "./AiForecastPanel";
import WorkspaceSectionTabs from "./WorkspaceSectionTabs";

interface AiRecommendationsHubProps {
  dataset: AiRecommendationsDataset;
  context: AiPortfolioForecastContext | null;
}

type AcceptedRecommendationMap = Record<string, string>;

type AiRecommendationSectionId =
  | "overview"
  | "school-actions"
  | "forecast"
  | "all";

const ACCEPTED_RECOMMENDATIONS_STORAGE_KEY =
  "ai-recommendations-accepted-v1";

const acceptedAtFormatter = new Intl.DateTimeFormat("en-ZA", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const getPriorityClasses = (priority: AiRecommendationSchool["priority"]) => {
  if (priority === "Immediate") {
    return "bg-rose-50 text-rose-700";
  }

  if (priority === "Planned") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-emerald-50 text-emerald-700";
};

const getConfidenceClasses = (confidence: AiRecommendationSchool["confidence"]) => {
  if (confidence === "high") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (confidence === "medium") {
    return "bg-sky-50 text-sky-700";
  }

  return "bg-slate-100 text-slate-700";
};

const getSegmentClasses = (segment: AiRecommendationSchool["segment"]) => {
  if (segment === "Recovery") {
    return "bg-rose-50 text-rose-700";
  }

  if (segment === "Stabilize") {
    return "bg-amber-50 text-amber-700";
  }

  if (segment === "Convert") {
    return "bg-sky-50 text-sky-700";
  }

  return "bg-emerald-50 text-emerald-700";
};

const getPlaybookToneClasses = (tone: AiRecommendationPlaybook["tone"]) => {
  if (tone === "rose") {
    return "border-rose-100/80 bg-[linear-gradient(135deg,rgba(255,241,242,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(254,226,226,0.84)_100%)]";
  }

  if (tone === "amber") {
    return "border-amber-100/80 bg-[linear-gradient(135deg,rgba(255,247,237,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(254,249,195,0.84)_100%)]";
  }

  if (tone === "emerald") {
    return "border-emerald-100/80 bg-[linear-gradient(135deg,rgba(220,252,231,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(209,250,229,0.84)_100%)]";
  }

  return "border-sky-100/80 bg-[linear-gradient(135deg,rgba(239,246,255,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(224,242,254,0.84)_100%)]";
};

const formatStatusLabel = (status: AiRecommendationSchool["status"]) =>
  status.charAt(0).toUpperCase() + status.slice(1);

const formatVelocity = (value: number) =>
  value > 0 ? `${value.toFixed(1).replace(/\.0$/, "")} days` : "No cadence yet";

const readAcceptedRecommendations = (): AcceptedRecommendationMap => {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const rawValue = window.localStorage.getItem(
      ACCEPTED_RECOMMENDATIONS_STORAGE_KEY
    );

    if (!rawValue) {
      return {};
    }

    const parsed = JSON.parse(rawValue) as unknown;

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const acceptedMap: AcceptedRecommendationMap = {};

    Object.entries(parsed as Record<string, unknown>).forEach(([key, value]) => {
      if (typeof value === "string" && value.trim().length > 0) {
        acceptedMap[key] = value;
      }
    });

    return acceptedMap;
  } catch {
    return {};
  }
};

export default function AiRecommendationsHub({
  dataset,
  context,
}: AiRecommendationsHubProps) {
  const [activeSection, setActiveSection] =
    useState<AiRecommendationSectionId>("overview");
  const [acceptedRecommendations, setAcceptedRecommendations] =
    useState<AcceptedRecommendationMap>(() => readAcceptedRecommendations());
  const activeRecommendations = dataset.recommendations.filter(
    (recommendation) => !acceptedRecommendations[recommendation.id]
  );
  const completedRecommendations = dataset.recommendations
    .filter((recommendation) => acceptedRecommendations[recommendation.id])
    .sort((left, right) => {
      const leftAcceptedAt = acceptedRecommendations[left.id] || "";
      const rightAcceptedAt = acceptedRecommendations[right.id] || "";
      return rightAcceptedAt.localeCompare(leftAcceptedAt);
    });
  const spotlightRecommendation = activeRecommendations[0] || null;
  const acceptedCount = completedRecommendations.length;
  const pendingCount = activeRecommendations.length;
  const pendingImmediateCount = activeRecommendations.filter(
    (recommendation) => recommendation.priority === "Immediate"
  ).length;
  const pendingPlannedCount = activeRecommendations.filter(
    (recommendation) => recommendation.priority === "Planned"
  ).length;
  const pendingMonitorCount = activeRecommendations.filter(
    (recommendation) => recommendation.priority === "Monitor"
  ).length;
  const sections = [
    {
      id: "overview",
      label: "Overview",
      description: "Summary",
      icon: Activity,
    },
    {
      id: "school-actions",
      label: "School Actions",
      description: "Queue",
      icon: School,
    },
    {
      id: "forecast",
      label: "Forecast",
      description: "Outlook",
      icon: TrendingUp,
    },
    {
      id: "all",
      label: "All Sections",
      description: "Everything",
      icon: ArrowUpRight,
    },
  ] as const;

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      ACCEPTED_RECOMMENDATIONS_STORAGE_KEY,
      JSON.stringify(acceptedRecommendations)
    );
  }, [acceptedRecommendations]);

  const acceptRecommendation = (recommendationId: string) => {
    setAcceptedRecommendations((current) => ({
      ...current,
      [recommendationId]: new Date().toISOString(),
    }));
  };

  const reopenRecommendation = (recommendationId: string) => {
    setAcceptedRecommendations((current) => {
      const nextState = { ...current };
      delete nextState[recommendationId];
      return nextState;
    });
  };

  return (
    <div className="space-y-6">
      <section className="surface-card relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-[-12%] top-[-24%] h-56 w-56 rounded-full bg-sky-200/35 blur-3xl" />
          <div className="absolute right-[-8%] top-[12%] h-48 w-48 rounded-full bg-indigo-200/30 blur-3xl" />
          <div className="absolute bottom-[-26%] left-[34%] h-52 w-52 rounded-full bg-emerald-200/22 blur-3xl" />
        </div>

        <div className="relative section-intro gap-6">
          <div>
            <span className="eyebrow-label">AI Strategy Layer</span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 md:text-[2.1rem]">
              AI recommendations and forecasting
            </h2>
            <p className="mt-3 max-w-3xl text-base text-slate-500">
              Ranked school actions and projected outcomes.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[24rem]">
            <div className="surface-panel px-4 py-4">
              <p className="eyebrow-label">Schools scored</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                {dataset.totalSchools}
              </p>
            </div>
            <div className="surface-panel px-4 py-4">
              <p className="eyebrow-label">Best-outcome lift</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                +{dataset.averageHealthLift}
              </p>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap gap-3">
          <span className="surface-chip">{pendingCount} pending actions</span>
          <span className="surface-chip">{acceptedCount} accepted actions</span>
          <span className="surface-chip">{pendingImmediateCount} intervene now</span>
          <span className="surface-chip">{pendingPlannedCount} planned moves</span>
          <span className="surface-chip">{pendingMonitorCount} monitor only</span>
          <span className="surface-chip">
            {dataset.averageCurrentHealth} to {dataset.averageProjectedHealth} avg health
          </span>
        </div>
      </section>

      <WorkspaceSectionTabs
        eyebrowLabel="Recommendation Sections"
        title="Focus the AI workspace"
        description="Jump between summary, queue, and forecast."
        sections={[...sections]}
        activeSection={activeSection}
        onChange={(sectionId) =>
          setActiveSection(sectionId as AiRecommendationSectionId)
        }
      />

      {(activeSection === "overview" || activeSection === "all") && (
        <section className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Schools analyzed"
              value={dataset.totalSchools.toString()}
              note="Schools ranked."
              icon={School}
            />
            <SummaryCard
              label="Immediate actions"
              value={pendingImmediateCount.toString()}
              note="Needs attention now."
              icon={ShieldAlert}
            />
            <SummaryCard
              label="Accepted actions"
              value={acceptedCount.toString()}
              note="Already approved."
              icon={CheckCheck}
            />
            <SummaryCard
              label="Avg health lift"
              value={`+${dataset.averageHealthLift}`}
              note="Projected lift."
              icon={TrendingUp}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            {dataset.playbooks.map((playbook) => (
              <article
                key={playbook.id}
                className={`rounded-[28px] border p-5 shadow-[0_22px_45px_-36px_rgba(15,23,42,0.22)] ${getPlaybookToneClasses(playbook.tone)}`}
              >
                <p className="eyebrow-label">Playbook</p>
                <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
                  {playbook.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {playbook.description}
                </p>
                <div className="mt-4 rounded-[20px] border border-white/70 bg-white/72 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Expected outcome
                  </p>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {playbook.expectedOutcome}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {(activeSection === "school-actions" || activeSection === "all") && (
        <section className="space-y-4">
          {!spotlightRecommendation ? (
            <div className="surface-card p-8 text-center">
              {acceptedCount > 0 ? (
                <>
                  <p className="text-sm font-semibold text-slate-900">
                    All suggestions are accepted.
                  </p>
                  <p className="mt-2 text-sm text-slate-500">Reopen any item below.</p>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  No recommendations yet.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-4 xl:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
                <article className="rounded-[32px] border border-slate-900/90 bg-[linear-gradient(135deg,#0f172a_0%,#172554_54%,#111827_100%)] p-6 text-white shadow-[0_32px_60px_-42px_rgba(15,23,42,0.76)] md:p-7">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">
                        <BrainCircuit size={13} />
                        Top recommendation
                      </span>
                      <h3 className="mt-4 text-2xl font-semibold tracking-tight">
                        {spotlightRecommendation.schoolName}
                      </h3>
                      <p className="mt-2 text-sm text-slate-300">
                        {spotlightRecommendation.recommendation}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityClasses(spotlightRecommendation.priority)}`}>
                        {spotlightRecommendation.priority}
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getSegmentClasses(spotlightRecommendation.segment)}`}>
                        {spotlightRecommendation.segment}
                      </span>
                      <button
                        type="button"
                        onClick={() => acceptRecommendation(spotlightRecommendation.id)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                      >
                        <CheckCheck size={14} />
                        Accept suggestion
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SpotlightMetric
                      label="Current health"
                      value={`${spotlightRecommendation.healthScore}/100`}
                    />
                    <SpotlightMetric
                      label="Projected health"
                      value={`${spotlightRecommendation.projectedHealthScore}/100`}
                    />
                    <SpotlightMetric
                      label="Velocity"
                      value={formatVelocity(spotlightRecommendation.projectedVelocityDays)}
                    />
                    <SpotlightMetric
                      label="Window"
                      value={spotlightRecommendation.forecastWindow}
                    />
                  </div>

                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
                        Best outcome
                      </p>
                      <p className="mt-3 text-sm leading-7 text-slate-200">
                        {spotlightRecommendation.bestOutcome}
                      </p>
                    </div>
                    <div className="rounded-[22px] border border-white/10 bg-white/6 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
                        Why now
                      </p>
                      <p className="mt-3 text-sm leading-7 text-slate-200">
                        {spotlightRecommendation.rationale}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 rounded-[22px] border border-white/10 bg-white/6 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
                      Forecasted impact
                    </p>
                    <p className="mt-3 text-sm leading-7 text-slate-200">
                      {spotlightRecommendation.expectedImpact}
                    </p>
                  </div>
                </article>

                <article className="surface-card p-5 md:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="eyebrow-label">Recommended queue</span>
                      <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                        Highest-priority schools to work next
                      </h3>
                    </div>
                    <span className="surface-chip">
                      {pendingCount} schools pending
                    </span>
                  </div>

                  <div className="mt-5 space-y-3">
                    {activeRecommendations.slice(0, 4).map((recommendation, index) => (
                      <div
                        key={recommendation.id}
                        className="rounded-[22px] border border-slate-200/80 bg-white/90 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-slate-950">
                              {index + 1}. {recommendation.schoolName}
                            </p>
                            <p className="mt-2 text-sm text-slate-500">
                              {recommendation.bestOutcome}
                            </p>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityClasses(recommendation.priority)}`}>
                            {recommendation.priority}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                {activeRecommendations.map((recommendation) => (
                  <article key={recommendation.id} className="surface-card p-5 md:p-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityClasses(recommendation.priority)}`}>
                            {recommendation.priority}
                          </span>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getSegmentClasses(recommendation.segment)}`}>
                            {recommendation.segment}
                          </span>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getConfidenceClasses(recommendation.confidence)}`}>
                            {recommendation.confidence} confidence
                          </span>
                        </div>
                        <h3 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                          {recommendation.schoolName}
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                          {formatStatusLabel(recommendation.status)} school •{" "}
                          {recommendation.churnRisk} churn risk • owner: {recommendation.owner}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="rounded-[20px] border border-slate-200/80 bg-slate-50/90 px-4 py-3 text-sm font-semibold text-slate-700">
                          {recommendation.forecastWindow}
                        </div>
                        <button
                          type="button"
                          onClick={() => acceptRecommendation(recommendation.id)}
                          className="inline-flex items-center gap-2 rounded-[20px] bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                        >
                          <CheckCheck size={16} />
                          Accept
                        </button>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      <MiniMetric
                        label="Health"
                        value={`${recommendation.healthScore} to ${recommendation.projectedHealthScore}`}
                      />
                      <MiniMetric
                        label="Velocity"
                        value={`${formatVelocity(recommendation.paymentVelocityDays)} to ${formatVelocity(recommendation.projectedVelocityDays)}`}
                      />
                      <MiniMetric
                        label="Overdue"
                        value={`${recommendation.overdueCount} to ${recommendation.projectedOverdueCount}`}
                      />
                      <MiniMetric
                        label="Learners"
                        value={recommendation.learnerCount.toString()}
                      />
                    </div>

                    <div className="mt-5 rounded-[22px] border border-slate-200/80 bg-slate-50/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                        Recommended move
                      </p>
                      <p className="mt-3 text-sm leading-7 text-slate-700">
                        {recommendation.recommendation}
                      </p>
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                          Best outcome
                        </p>
                        <p className="mt-2 text-sm leading-7 text-slate-600">
                          {recommendation.bestOutcome}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                          Forecast impact
                        </p>
                        <p className="mt-2 text-sm leading-7 text-slate-600">
                          {recommendation.expectedImpact}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {completedRecommendations.length > 0 ? (
            <section className="surface-card p-5 md:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <span className="eyebrow-label">Accepted Queue</span>
                  <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                    Accepted suggestions
                  </h3>
                  <p className="mt-2 max-w-3xl text-sm text-slate-500">Saved on this device.</p>
                </div>
                <span className="surface-chip">{acceptedCount} accepted</span>
              </div>

              <div className="mt-5 grid gap-4 xl:grid-cols-2">
                {completedRecommendations.map((recommendation) => (
                  <article
                    key={recommendation.id}
                    className="rounded-[24px] border border-emerald-100/80 bg-[linear-gradient(135deg,rgba(236,253,245,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(209,250,229,0.84)_100%)] p-5"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                            Accepted
                          </span>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getSegmentClasses(recommendation.segment)}`}>
                            {recommendation.segment}
                          </span>
                        </div>
                        <h3 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                          {recommendation.schoolName}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600">
                          Accepted{" "}
                          {acceptedAtFormatter.format(
                            new Date(acceptedRecommendations[recommendation.id])
                          )}{" "}
                          • owner: {recommendation.owner}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => reopenRecommendation(recommendation.id)}
                        className="inline-flex items-center gap-2 rounded-[20px] border border-slate-200/80 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950"
                      >
                        <RotateCcw size={16} />
                        Reopen
                      </button>
                    </div>

                    <div className="mt-5 rounded-[20px] border border-white/70 bg-white/72 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                        Approved move
                      </p>
                      <p className="mt-3 text-sm leading-7 text-slate-700">
                        {recommendation.recommendation}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </section>
      )}

      {(activeSection === "forecast" || activeSection === "all") && (
        <section className="space-y-4">
          <div className="surface-card p-5 md:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="eyebrow-label">Forecast Layer</span>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                  Portfolio forecast
                </h3>
                <p className="mt-2 max-w-3xl text-sm text-slate-500">Current outlook and timing.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <span className="surface-chip">
                  {pendingImmediateCount} high-priority schools in scope
                </span>
                <span className="surface-chip">
                  {dataset.averageProjectedHealth}/100 projected portfolio health
                </span>
                <span className="surface-chip">
                  <Clock3 size={14} />
                  14 to 45 day action windows
                </span>
                <span className="surface-chip">{acceptedCount} suggestions accepted</span>
              </div>
            </div>
          </div>

          <AiForecastPanel context={context} />
        </section>
      )}
    </div>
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
  icon: typeof Activity;
}) {
  return (
    <article className="surface-card p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
        >
          <Icon size={20} />
        </div>
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
        {value}
      </p>
      <p className="mt-3 text-sm leading-7 text-slate-500">{note}</p>
    </article>
  );
}

function SpotlightMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[20px] border border-white/10 bg-white/6 px-4 py-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold tracking-tight text-white">{value}</p>
    </div>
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
    <div className="rounded-[20px] border border-slate-200/80 bg-slate-50/90 px-4 py-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
