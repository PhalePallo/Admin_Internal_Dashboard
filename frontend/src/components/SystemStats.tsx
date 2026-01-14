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
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 rounded-xl border border-slate-200"
        >
          <p className="text-xs text-slate-600 font-medium">{stat.label}</p>
          <p className={`text-2xl font-bold mt-1 ${getColorClass(index)}`}>
            {stat.value}
          </p>
          <p className="text-xs text-slate-500 mt-1">{stat.description}</p>
        </div>
      ))}
    </div>
  );
}

function getColorClass(index: number): string {
  const colors = ["text-green-600", "text-blue-600", "text-purple-600"];
  return colors[index % colors.length];
}
