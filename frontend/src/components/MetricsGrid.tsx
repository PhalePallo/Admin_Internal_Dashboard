import {
  Users,
  School,
  DollarSign,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

interface MetricCard {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  bgColor: string;
  textColor: string;
  trend?: string;
  isAlert?: boolean;
}

interface MetricsGridProps {
  metrics: MetricCard[];
}

export default function MetricsGrid({ metrics }: MetricsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
      {metrics.map((metric, index) => {
        const Icon = metric.icon;
        return (
          <div
            key={index}
            className={`bg-white p-6 rounded-2xl border ${
              metric.isAlert
                ? "border-amber-200 bg-amber-50"
                : "border-slate-200"
            } shadow-sm hover:shadow-md transition-shadow`}
          >
            <div className="flex items-start justify-between mb-4">
              <div
                className={`w-12 h-12 ${metric.bgColor} ${metric.textColor} rounded-lg flex items-center justify-center`}
              >
                <Icon size={24} />
              </div>
              {metric.trend && !metric.isAlert && (
                <div className="flex items-center gap-1 text-xs text-green-600 font-semibold bg-green-50 px-2 py-1 rounded">
                  <TrendingUp size={14} />
                  {metric.trend}
                </div>
              )}
              {metric.isAlert && (
                <div className="flex items-center gap-1 text-xs text-amber-600 font-semibold bg-amber-100 px-2 py-1 rounded">
                  <span>Action needed</span>
                </div>
              )}
            </div>
            <h3
              className={`text-sm font-medium ${
                metric.isAlert ? "text-amber-700" : "text-slate-500"
              } mb-1`}
            >
              {metric.title}
            </h3>
            <p
              className={`text-4xl font-bold ${
                metric.isAlert ? "text-amber-900" : "text-slate-900"
              }`}
            >
              {metric.value}
            </p>
            <p
              className={`text-xs ${
                metric.isAlert ? "text-amber-600" : "text-slate-400"
              } mt-3`}
            >
              {metric.description}
            </p>
          </div>
        );
      })}
    </div>
  );
}
