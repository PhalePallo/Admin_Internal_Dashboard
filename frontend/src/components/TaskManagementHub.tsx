import type { TaskManagementMetrics } from "../utils/managementHubs";

interface TaskManagementHubProps {
  metrics: TaskManagementMetrics;
}

export default function TaskManagementHub({
  metrics,
}: TaskManagementHubProps) {
  return (
    <div className="space-y-6">
      <div className="surface-card p-6">
        <span className="eyebrow-label">Operations</span>
        <h2 className="text-2xl font-bold text-slate-900">Task Management</h2>
        <p className="text-slate-500 mt-1">
          Operational queues for onboarding, support, SLA tracking, and payment
          issue resolution.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">
          {metrics.queueMetrics.map((metric) => (
            <div key={metric.label} className="surface-panel p-4">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${metric.tone}`}
              >
                {metric.label}
              </span>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {metric.value}
              </p>
              <p className="text-xs text-slate-500 mt-2">{metric.note}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <TaskColumn
          title="Onboarding"
          description="Schools needing activation and provisioning movement."
          items={metrics.onboardingTasks}
          emptyLabel="No onboarding tasks need escalation right now."
        />
        <TaskColumn
          title="Customer Support"
          description="School queries and SLA-driven ticket follow-up."
          items={metrics.supportTasks}
          emptyLabel="Support workload is clear."
        />
        <TaskColumn
          title="Payment Resolution"
          description="Pending and overdue collection flows requiring action."
          items={metrics.paymentTasks}
          emptyLabel="No payment issue tasks are waiting."
        />
      </div>
    </div>
  );
}

function TaskColumn({
  title,
  description,
  items,
  emptyLabel,
}: {
  title: string;
  description: string;
  items: TaskManagementMetrics["onboardingTasks"];
  emptyLabel: string;
}) {
  return (
    <div className="surface-card p-6">
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1">{description}</p>

      {items.length > 0 ? (
        <div className="space-y-3 mt-5">
          {items.map((item) => (
            <div key={item.id} className="surface-panel p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    {item.description}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${item.tone}`}
                >
                  {item.dueLabel}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-3">Owner: {item.owner}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="surface-panel border-dashed px-4 py-8 mt-5 text-center text-sm text-slate-500">
          {emptyLabel}
        </div>
      )}
    </div>
  );
}
