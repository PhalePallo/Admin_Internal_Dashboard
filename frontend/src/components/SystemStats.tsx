interface StatItem {
  label: string;
  value: string;
  description: string;
}

interface SystemStatsProps {
  stats: StatItem[];
}

export default function SystemStats({ stats }: SystemStatsProps) {
  return (
    <section className="surface-card p-6 md:p-7">
      <div className="mb-5">
        <span className="eyebrow-label">Live Records</span>
        <h2 className="mt-2 text-xl font-bold text-slate-900">
          Platform Record Snapshot
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Current counts from users, learners, payments, and support.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <div key={index} className="surface-panel p-5">
            <p className="eyebrow-label">{stat.label}</p>
            <p className={`mt-3 text-[2rem] font-semibold ${getColorClass(index)}`}>
              {stat.value}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {stat.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function getColorClass(index: number): string {
  const colors = ["text-emerald-700", "text-blue-700", "text-indigo-700"];
  return colors[index % colors.length];
}
