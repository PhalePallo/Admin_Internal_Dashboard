import type {
  CollectionActivityMetrics,
  ProductAdoptionMetrics,
} from "../utils/dashboardMetrics";

interface RecentStudent {
  id: string;
  name: string;
  initials: string;
  timestamp: string;
  color: string;
}

interface ActivityCardsProps {
  recentStudents: RecentStudent[];
  collectionActivity: CollectionActivityMetrics;
  productAdoption: ProductAdoptionMetrics;
}

export default function ActivityCards({
  recentStudents,
  collectionActivity,
  productAdoption,
}: ActivityCardsProps) {
  const statusStyles = {
    successful: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    failed: "bg-rose-50 text-rose-700",
  } as const;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(300px,0.78fr)_minmax(0,1.22fr)]">
        <div className="surface-card self-start p-6 md:p-7">
          <span className="eyebrow-label">People</span>
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Recent Student Records
          </h2>
          {recentStudents.length > 0 ? (
            <div className="space-y-3">
              {recentStudents.map((student, index) => (
                <div
                  key={student.id}
                  className={`flex items-center gap-3 ${
                    index !== recentStudents.length - 1
                      ? "pb-3 border-b border-slate-100"
                      : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold ${student.color}`}
                  >
                    {student.initials}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {student.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Added {student.timestamp}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="surface-panel border-dashed px-4 py-8 text-center text-sm text-slate-500">
              No recent student records are available yet.
            </div>
          )}
        </div>

        <div className="surface-card self-start p-6 md:p-7">
          <div className="flex flex-col gap-2 mb-5 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow-label">Collections</span>
              <h2 className="text-xl font-bold text-slate-900">
                Collections & Payment Activity
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Totals based on current payment records and statuses.
              </p>
            </div>
            <div className="surface-chip">
              {collectionActivity.recentTransactions.length} recent transactions
            </div>
          </div>

          <div className="mb-6 grid gap-3 md:grid-cols-3">
            {collectionActivity.summaries.map((summary) => (
              <div key={summary.label} className="surface-panel p-4 md:p-5">
                <p className="eyebrow-label">{summary.label}</p>
                <p className="text-2xl font-semibold text-slate-950 mt-2">
                  {summary.value}
                </p>
                <p className="text-sm text-slate-500 mt-1">{summary.note}</p>
              </div>
            ))}
          </div>

          <div className="surface-panel p-5 md:p-6">
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)]">
              <div>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Success vs failure rate
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      Based on current payment status records.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-slate-900">
                      {collectionActivity.successRate}%
                    </p>
                    <p className="text-xs font-medium text-slate-500">success</p>
                  </div>
                </div>
                <div className="h-3 flex overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className="bg-emerald-500"
                    style={{ width: `${collectionActivity.successRate}%` }}
                  />
                  <div
                    className="bg-rose-500"
                    style={{ width: `${collectionActivity.failureRate}%` }}
                  />
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="font-medium text-emerald-700">
                    Successful: {collectionActivity.successfulCount}
                  </span>
                  <span className="font-medium text-rose-700">
                    Failed: {collectionActivity.failedCount}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
                <div className="rounded-[20px] border border-emerald-100/80 bg-emerald-50/80 px-4 py-4">
                  <p className="eyebrow-label text-emerald-600/70">Successful</p>
                  <p className="mt-2 text-2xl font-bold text-emerald-700">
                    {collectionActivity.successfulCount}
                  </p>
                </div>
                <div className="rounded-[20px] border border-rose-100/80 bg-rose-50/80 px-4 py-4">
                  <p className="eyebrow-label text-rose-600/70">Failed</p>
                  <p className="mt-2 text-2xl font-bold text-rose-700">
                    {collectionActivity.failedCount}
                  </p>
                </div>
                <div className="rounded-[20px] border border-amber-100/80 bg-amber-50/80 px-4 py-4">
                  <p className="eyebrow-label text-amber-600/70">Pending</p>
                  <p className="mt-2 text-2xl font-bold text-amber-700">
                    {collectionActivity.pendingCount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Recent transactions
              </h3>
              <span className="text-xs text-slate-400">
                {collectionActivity.recentTransactions.length} shown
              </span>
            </div>
            {collectionActivity.recentTransactions.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {collectionActivity.recentTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="surface-panel bg-white/72 p-4 md:p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-slate-900 truncate">
                          {transaction.title}
                        </p>
                        <p className="text-sm text-slate-500 mt-1 truncate">
                          {transaction.subtitle}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[transaction.status]}`}
                      >
                        {transaction.status}
                      </span>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-3">
                      <p className="text-xl font-bold text-slate-900">
                        {transaction.amount}
                      </p>
                      <p className="text-xs text-slate-400">
                        {transaction.timestamp}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="surface-panel border-dashed px-4 py-6 text-center text-sm text-slate-500">
                No recent payment records were returned.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="surface-card p-6 md:p-7">
        <div className="flex flex-col gap-2 mb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="eyebrow-label">Adoption</span>
            <h2 className="text-xl font-bold text-slate-900">
              Product Adoption Overview
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {productAdoption.activeSchoolsCount} of{" "}
              {productAdoption.totalSchoolsCount} schools showed module activity
              patterns in the last 30 days.
            </p>
          </div>
          <div className="surface-chip">
            Estimated from current platform activity
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {productAdoption.modules.map((module) => (
            <div key={module.module} className="surface-panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-slate-900">
                    {module.module}
                  </p>
                  <p className="text-sm leading-6 text-slate-500 mt-2">
                    {module.description}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${module.badgeClass}`}
                >
                  {module.schoolCount} schools
                </span>
              </div>
              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${module.barClass}`}
                  style={{ width: `${module.adoptionRate}%` }}
                />
              </div>
              <p className="text-sm font-medium text-slate-600 mt-3">
                {module.adoptionRate}% adoption
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
