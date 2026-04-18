import type { FinanceMetrics } from "../utils/managementHubs";

interface FinanceHubProps {
  metrics: FinanceMetrics;
  refreshedAt?: number | null;
}

const formatRefreshLabel = (value?: number | null) => {
  if (!value) {
    return "Waiting for live refresh";
  }

  const elapsedMinutes = Math.max(
    0,
    Math.floor((Date.now() - value) / (60 * 1000))
  );

  if (elapsedMinutes < 1) {
    return "Refreshed just now";
  }

  if (elapsedMinutes === 1) {
    return "Refreshed 1 min ago";
  }

  return `Refreshed ${elapsedMinutes} mins ago`;
};

const describeFailureReason = (reason: string) => {
  const normalizedReason = reason.toLowerCase();

  if (normalizedReason.includes("overdue")) {
    return "Accounts already behind schedule and likely to need collections follow-up.";
  }

  if (normalizedReason.includes("pending")) {
    return "Collections are still unresolved and may convert into late payments.";
  }

  if (normalizedReason.includes("failed")) {
    return "Collection attempts did not complete successfully.";
  }

  return "Recent payment activity issue surfaced from the live finance feed.";
};

export default function FinanceHub({
  metrics,
  refreshedAt = null,
}: FinanceHubProps) {
  return (
    <div className="space-y-6">
      <div className="surface-card p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <span className="eyebrow-label">Revenue</span>
            <h2 className="text-2xl font-bold text-slate-900">Finance Hub</h2>
            <p className="mt-1 text-slate-500">
              Collections, school payment performance, and revenue risk indicators.
            </p>
          </div>

          <span className="surface-chip">{formatRefreshLabel(refreshedAt)}</span>
        </div>

        <div className="surface-panel mt-6 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="eyebrow-label">Coverage snapshot</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {metrics.confidenceNote}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Portfolio totals may be higher than school totals when payment or
                learner linkage is incomplete.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="surface-chip">
                Portfolio schools {metrics.coverage.schoolsInPortfolio}
              </span>
              <span className="surface-chip">
                Linked schools {metrics.coverage.linkedSchools}
              </span>
              <span className="surface-chip">
                Learner-linked {metrics.coverage.learnerLinkedSchools}
              </span>
              <span className="surface-chip">
                Awaiting linkage {metrics.coverage.unlinkedSchools}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FinanceMetric
            label="Total collections"
            value={metrics.totalCollections}
            note="Based on successful paid amounts in the live finance feed."
          />
          <FinanceMetric
            label="Outstanding balances"
            value={metrics.outstandingBalance}
            note="Outstanding totals can exist even when schools are not fully linked yet."
          />
          <FinanceMetric
            label="Run-rate projection"
            value={metrics.projectedCashFlow}
            note="Simple annualized inference from successful collections, not a predictive forecast."
          />
          <FinanceMetric
            label="At-risk revenue"
            value={metrics.atRiskRevenue}
            note="Includes pending and overdue payment accounts needing follow-up."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="surface-card p-6 xl:col-span-7">
          <h3 className="text-lg font-bold text-slate-900">Payment Trends</h3>
          <p className="mt-1 text-sm text-slate-500">
            Collections performance by day, week, and term.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TrendCard label="Today" value={metrics.collectedToday} />
            <TrendCard label="This week" value={metrics.collectedThisWeek} />
            <TrendCard label="This term" value={metrics.collectedThisTerm} />
          </div>

          <div className="mt-6">
            <h4 className="text-base font-semibold text-slate-900">
              Collections Per School
            </h4>
            {metrics.schoolMetrics.length > 0 ? (
              <div className="mt-4 space-y-3">
                {metrics.schoolMetrics.map((school) => (
                  <div
                    key={school.schoolName}
                    className="surface-panel flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {school.schoolName}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Outstanding {school.outstanding}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {school.collections}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          school.risk === "High"
                            ? "bg-rose-50 text-rose-700"
                            : school.risk === "Medium"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {school.risk} risk
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="surface-panel border-dashed mt-4 px-4 py-8 text-center text-sm text-slate-500">
                No school-linked payment activity is available yet. Payment records
                exist at the portfolio level, but {metrics.coverage.unlinkedSchools} of{" "}
                {metrics.coverage.schoolsInPortfolio} schools are still awaiting
                payment linkage.
              </div>
            )}
          </div>
        </div>

        <div className="surface-card p-6 xl:col-span-5">
          <h3 className="text-lg font-bold text-slate-900">Collection Health</h3>
          <p className="mt-1 text-sm text-slate-500">
            On-time versus late performance based on current payment statuses.
          </p>

          <div className="surface-panel mt-5 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">On-time vs late</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {metrics.onTimeRate}% / {metrics.lateRate}%
                </p>
              </div>
              <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                {metrics.topPlanLabel}
              </div>
            </div>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="bg-emerald-500"
                style={{ width: `${metrics.onTimeRate}%` }}
              />
              <div
                className="bg-amber-500"
                style={{ width: `${metrics.lateRate}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Payment status totals are live, but school-level breakdowns depend on
              linkage completeness.
            </p>
          </div>

          <div className="mt-6">
            <h4 className="text-base font-semibold text-slate-900">
              Payment Issue Breakdown
            </h4>
            <div className="mt-4 space-y-3">
              {metrics.failureMetrics.map((failure) => (
                <div
                  key={failure.reason}
                  className="surface-panel px-4 py-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-slate-600">{failure.reason}</p>
                    <span className="text-lg font-bold text-slate-900">
                      {failure.count}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {describeFailureReason(failure.reason)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FinanceMetric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="surface-panel p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      {note ? <p className="mt-1 text-xs text-slate-500">{note}</p> : null}
    </div>
  );
}

function TrendCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-panel p-4">
      <p className="eyebrow-label">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
