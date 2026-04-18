import { TrendingUp } from "lucide-react";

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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric, index) => {
        const Icon = metric.icon;
        return (
          <div
            key={index}
            className={`surface-card p-5 md:p-6 ${
              metric.isAlert
                ? "border-amber-200/80 bg-amber-50/90"
                : ""
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${metric.bgColor} ${metric.textColor}`}
              >
                <Icon size={20} />
              </div>
              {metric.trend && !metric.isAlert && (
                <div className="surface-chip gap-1 border-emerald-100/80 bg-emerald-50/90 text-emerald-700">
                  <TrendingUp size={14} />
                  {metric.trend}
                </div>
              )}
              {metric.isAlert && (
                <div className="surface-chip text-amber-700 border-amber-100/80 bg-amber-50/90">
                  <span>Action needed</span>
                </div>
              )}
            </div>

            <div className="mt-5">
              <h3
                className={`text-sm font-medium ${
                  metric.isAlert ? "text-amber-700" : "text-slate-500"
                }`}
              >
                {metric.title}
              </h3>
              <p
                className={`mt-3 text-[2.15rem] font-semibold leading-none tracking-tight ${
                  metric.isAlert ? "text-amber-900" : "text-slate-950"
                }`}
              >
                {metric.value}
              </p>
            </div>

            <div className="mt-5 border-t border-slate-100/90 pt-4">
              <p
                className={`text-sm leading-6 ${
                  metric.isAlert ? "text-amber-700" : "text-slate-500"
                }`}
              >
                {metric.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
