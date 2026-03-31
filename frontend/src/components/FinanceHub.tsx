import type { FinanceMetrics } from "../utils/managementHubs";

interface FinanceHubProps {
  metrics: FinanceMetrics;
}

export default function FinanceHub({ metrics }: FinanceHubProps) {
  return (
    <div className="space-y-6">
      <div className="surface-card p-6">
        <span className="eyebrow-label">Revenue</span>
        <h2 className="text-2xl font-bold text-slate-900">Finance Hub</h2>
        <p className="text-slate-500 mt-1">
          Collections, school payment performance, and revenue risk indicators.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">
          <FinanceMetric label="Total collections" value={metrics.totalCollections} />
          <FinanceMetric label="Outstanding balances" value={metrics.outstandingBalance} />
          <FinanceMetric label="Run-rate projection" value={metrics.projectedCashFlow} />
          <FinanceMetric label="At-risk revenue" value={metrics.atRiskRevenue} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="surface-card p-6 xl:col-span-7">
          <h3 className="text-lg font-bold text-slate-900">Payment Trends</h3>
          <p className="text-sm text-slate-500 mt-1">
            Collections performance by day, week, and term.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
            <TrendCard label="Today" value={metrics.collectedToday} />
            <TrendCard label="This week" value={metrics.collectedThisWeek} />
            <TrendCard label="This term" value={metrics.collectedThisTerm} />
          </div>

          <div className="mt-6">
            <h4 className="text-base font-semibold text-slate-900">
              Collections Per School
            </h4>
            {metrics.schoolMetrics.length > 0 ? (
              <div className="space-y-3 mt-4">
                {metrics.schoolMetrics.map((school) => (
                  <div
                    key={school.schoolName}
                    className="surface-panel px-4 py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {school.schoolName}
                      </p>
                      <p className="text-sm text-slate-500 mt-1">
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
                No school-linked payment activity is available yet.
              </div>
            )}
          </div>
        </div>

        <div className="surface-card p-6 xl:col-span-5">
          <h3 className="text-lg font-bold text-slate-900">
            Collection Health
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            On-time versus late performance based on current payment statuses.
          </p>

          <div className="surface-panel p-5 mt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">On-time vs late</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {metrics.onTimeRate}% / {metrics.lateRate}%
                </p>
              </div>
              <div className="rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                {metrics.topPlanLabel}
              </div>
            </div>
            <div className="mt-4 h-3 rounded-full bg-slate-200/80 overflow-hidden flex">
              <div
                className="bg-emerald-500"
                style={{ width: `${metrics.onTimeRate}%` }}
              />
              <div
                className="bg-amber-500"
                style={{ width: `${metrics.lateRate}%` }}
              />
            </div>
          </div>

          <div className="mt-6">
            <h4 className="text-base font-semibold text-slate-900">
              Payment Issue Breakdown
            </h4>
            <div className="space-y-3 mt-4">
              {metrics.failureMetrics.map((failure) => (
                <div
                  key={failure.reason}
                className="surface-panel px-4 py-4 flex items-center justify-between gap-4"
                >
                  <p className="text-sm text-slate-600">{failure.reason}</p>
                  <span className="text-lg font-bold text-slate-900">
                    {failure.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FinanceMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-panel p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-3xl font-bold text-slate-900 mt-2">{value}</p>
    </div>
  );
}

function TrendCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-panel p-4">
      <p className="eyebrow-label">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-2">{value}</p>
    </div>
  );
}
