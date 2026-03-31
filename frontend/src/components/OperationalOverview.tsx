import { useState } from "react";
import { ArrowRight, HeartHandshake, TriangleAlert, ListTodo } from "lucide-react";
import type {
  AttentionItem,
  CustomerSatisfactionMetrics,
  DashboardAlert,
  DashboardNavTarget,
  DashboardSeverity,
} from "../utils/dashboardMetrics";

interface OperationalOverviewProps {
  satisfaction: CustomerSatisfactionMetrics;
  alerts: DashboardAlert[];
  attentionItems: AttentionItem[];
  onNavigate: (target: DashboardNavTarget) => void;
}

const severityStyles: Record<DashboardSeverity, string> = {
  low: "bg-slate-100 text-slate-700",
  medium: "bg-amber-50 text-amber-700",
  high: "bg-rose-50 text-rose-700",
};

export default function OperationalOverview({
  satisfaction,
  alerts,
  attentionItems,
  onNavigate,
}: OperationalOverviewProps) {
  const [severityFilter, setSeverityFilter] = useState<
    "all" | DashboardSeverity
  >("all");

  const filteredAlerts =
    severityFilter === "all"
      ? alerts
      : alerts.filter((alert) => alert.severity === severityFilter);

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="surface-card p-6 md:p-7">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="eyebrow-label">Satisfaction</span>
            <h2 className="text-xl font-bold text-slate-900">
              Customer Satisfaction Indicators
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Support activity is the current sentiment signal while direct NPS
              data is unavailable.
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50/80 text-emerald-700">
            <HeartHandshake size={22} />
          </div>
        </div>

        <div className="surface-panel mb-4 p-5 md:p-6">
          <p className="eyebrow-label">Resolution Health</p>
          <div className="flex items-end justify-between gap-4 mt-2">
            <div>
              <p className="text-4xl font-bold text-slate-900">
                {satisfaction.resolutionRate}%
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {satisfaction.totalTickets} total tickets tracked
              </p>
            </div>
            <div className="surface-chip">
              {satisfaction.npsLabel}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-[20px] border border-rose-100/80 bg-rose-50/80 p-4">
            <p className="text-sm text-slate-500">Open</p>
            <p className="text-2xl font-bold text-rose-700 mt-1.5">
              {satisfaction.openCount}
            </p>
          </div>
          <div className="rounded-[20px] border border-amber-100/80 bg-amber-50/80 p-4">
            <p className="text-sm text-slate-500">Pending</p>
            <p className="text-2xl font-bold text-amber-700 mt-1.5">
              {satisfaction.pendingCount}
            </p>
          </div>
          <div className="rounded-[20px] border border-emerald-100/80 bg-emerald-50/80 p-4">
            <p className="text-sm text-slate-500">Resolved</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1.5">
              {satisfaction.resolvedCount}
            </p>
          </div>
          <div className="surface-panel p-4">
            <p className="text-sm text-slate-500">Closed</p>
            <p className="text-2xl font-bold text-slate-700 mt-1.5">
              {satisfaction.closedCount}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="surface-panel p-4">
            <p className="eyebrow-label">Feedback Signal</p>
            <p className="text-sm text-slate-600 mt-2">
              {satisfaction.feedbackSummary}
            </p>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{satisfaction.oldestOpenLabel}</span>
            <span>{satisfaction.recentActivityLabel}</span>
          </div>
        </div>
      </section>

      <div className="space-y-6">
        <section className="surface-card p-6 md:p-7">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <span className="eyebrow-label">Alerts</span>
              <h2 className="text-xl font-bold text-slate-900">
                Alerts & Daily/Weekly Summaries
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Alerts generated from payments, onboarding, and support
                activity.
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50/80 text-rose-700">
              <TriangleAlert size={22} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {(["all", "high", "medium", "low"] as const).map((filterValue) => (
              <button
                key={filterValue}
                type="button"
                onClick={() => setSeverityFilter(filterValue)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  severityFilter === filterValue
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100/90 text-slate-600 hover:bg-slate-200/80"
                }`}
              >
                {filterValue === "all"
                  ? "All alerts"
                  : `${filterValue[0].toUpperCase()}${filterValue.slice(1)}`}
              </button>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {filteredAlerts.length > 0 ? (
              filteredAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onNavigate(alert.targetNav)}
                  className="surface-panel w-full p-4 text-left transition-colors hover:border-slate-300"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${severityStyles[alert.severity]}`}
                        >
                          {alert.severity}
                        </span>
                        <span className="text-xs text-slate-400">
                          {alert.timestamp}
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-900">
                        {alert.title}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {alert.description}
                      </p>
                    </div>
                    <ArrowRight className="shrink-0 text-slate-400" size={18} />
                  </div>
                </button>
              ))
            ) : (
              <div className="surface-panel border-dashed px-4 py-8 text-center text-sm text-slate-500 lg:col-span-2">
                No alerts matched the selected filter.
              </div>
            )}
          </div>
        </section>

        <section className="surface-card p-6 md:p-7">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <span className="eyebrow-label">Priority</span>
              <h2 className="text-xl font-bold text-slate-900">
                What Needs Your Attention Today
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Priority-ranked actions derived from current queue and risk signals.
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50/80 text-blue-700">
              <ListTodo size={22} />
            </div>
          </div>

          <div className="space-y-3">
            {attentionItems.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.targetNav)}
                className="surface-panel w-full p-4 text-left transition-colors hover:border-slate-300"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-700">
                    {index + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${severityStyles[item.severity]}`}
                      >
                        {item.severity}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">
                        {item.ctaLabel}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      {item.description}
                    </p>
                  </div>
                  <ArrowRight className="shrink-0 text-slate-400" size={18} />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
