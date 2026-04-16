import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CircleDollarSign,
  Download,
  Filter,
  TrendingUp,
} from "lucide-react";
import { formatCurrency } from "../utils/dashboardMetrics";
import WorkspaceSectionTabs from "./WorkspaceSectionTabs";
import type {
  AiAttributionWindow,
  AiEffectivenessDataset,
  AiEffectivenessDimension,
  AiEffectivenessFilters,
  AiEffectivenessScope,
} from "../utils/reportingInsights";

interface AiEffectivenessHubProps {
  filters: AiEffectivenessFilters;
  dataset: AiEffectivenessDataset;
  onFiltersChange: (nextFilters: AiEffectivenessFilters) => void;
}

type AiEffectivenessSectionId = "overview" | "controls" | "breakdown" | "all";

const scopeOptions: AiEffectivenessScope[] = [
  "Current portfolio",
  "Active schools",
  "At-risk schools",
];

const dimensionOptions: AiEffectivenessDimension[] = [
  "Channel",
  "Template",
  "Segment",
];

const attributionOptions: AiAttributionWindow[] = [
  "7 days",
  "14 days",
  "30 days",
];

const formatRoi = (value: number | null) => (value === null ? "N/A" : `${value}%`);

const escapeCsv = (value: string | number) =>
  `"${String(value).replace(/"/g, "\"\"")}"`;

const downloadFile = (
  contents: string,
  filename: string,
  contentType: string
) => {
  const blob = new Blob([contents], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export default function AiEffectivenessHub({
  filters,
  dataset,
  onFiltersChange,
}: AiEffectivenessHubProps) {
  const [activeSection, setActiveSection] =
    useState<AiEffectivenessSectionId>("overview");

  function updateFilter<K extends keyof AiEffectivenessFilters>(
    key: K,
    value: AiEffectivenessFilters[K]
  ) {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  }

  const metrics = [
    {
      label: "Actions",
      value: dataset.totals.actions.toLocaleString(),
      note: "Modeled actions.",
      icon: Activity,
      accentClass:
        "border-sky-100/70 bg-[linear-gradient(135deg,rgba(224,242,254,0.96)_0%,rgba(255,255,255,0.92)_58%,rgba(224,231,255,0.86)_100%)]",
      iconClass: "bg-sky-500/12 text-sky-700",
    },
    {
      label: "Attributed payments",
      value: dataset.totals.attributedPayments.toLocaleString(),
      note: "Payments in scope.",
      icon: TrendingUp,
      accentClass:
        "border-emerald-100/70 bg-[linear-gradient(135deg,rgba(220,252,231,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(209,250,229,0.82)_100%)]",
      iconClass: "bg-emerald-500/12 text-emerald-700",
    },
    {
      label: "Revenue",
      value: formatCurrency(dataset.totals.revenue),
      note: "Revenue in range.",
      icon: CircleDollarSign,
      accentClass:
        "border-amber-100/70 bg-[linear-gradient(135deg,rgba(255,247,237,0.98)_0%,rgba(255,255,255,0.92)_58%,rgba(254,249,195,0.84)_100%)]",
      iconClass: "bg-amber-500/12 text-amber-700",
    },
    {
      label: "ROI",
      value: formatRoi(dataset.totals.roi),
      note: "Modeled ROI.",
      icon: ArrowUpRight,
      accentClass:
        "border-violet-100/70 bg-[linear-gradient(135deg,rgba(243,232,255,0.96)_0%,rgba(255,255,255,0.92)_58%,rgba(237,233,254,0.82)_100%)]",
      iconClass: "bg-violet-500/12 text-violet-700",
    },
  ];
  const sections = [
    {
      id: "overview",
      label: "Overview",
      description: "KPIs",
      icon: Activity,
    },
    {
      id: "controls",
      label: "Controls",
      description: "Filters",
      icon: Filter,
    },
    {
      id: "breakdown",
      label: "Breakdown",
      description: "Table",
      icon: TrendingUp,
    },
    {
      id: "all",
      label: "All Sections",
      description: "Everything",
      icon: ArrowUpRight,
    },
  ] as const;

  const exportCsv = () => {
    const rows = [
      [
        "Value",
        "Actions",
        "Attributed Payments",
        "Full",
        "Partial",
        "Revenue",
        "Cost",
        "Revenue / Action",
        "Effective %",
        "ROI %",
      ],
      ...dataset.rows.map((row) => [
        row.label,
        row.actions,
        row.attributedPayments,
        row.fullCount,
        row.partialCount,
        row.revenue,
        row.cost,
        row.revenuePerAction,
        row.effectiveRate,
        row.roi === null ? "N/A" : row.roi,
      ]),
    ];

    const contents = rows
      .map((row) => row.map((value) => escapeCsv(value)).join(","))
      .join("\n");

    downloadFile(contents, "ai-effectiveness.csv", "text/csv;charset=utf-8");
  };

  const exportJson = () => {
    downloadFile(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          filters,
          dataset,
        },
        null,
        2
      ),
      "ai-effectiveness.json",
      "application/json;charset=utf-8"
    );
  };

  return (
    <div className="space-y-6">
      <section className="surface-card p-6 md:p-8">
        <div className="section-intro gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-emerald-100 text-emerald-700 shadow-[0_20px_40px_-28px_rgba(16,185,129,0.7)]">
              <Activity size={28} />
            </div>
            <div>
              <span className="eyebrow-label">AI Effectiveness</span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 md:text-[2rem]">
                Action effectiveness
              </h2>
              <p className="mt-3 section-copy">Actions, revenue, and ROI.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-[18px] border border-slate-200/80 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-900"
            >
              <Download size={16} />
              CSV
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-2 rounded-[18px] border border-slate-900 bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-900"
            >
              <Download size={16} />
              JSON
            </button>
          </div>
        </div>
      </section>

      <WorkspaceSectionTabs
        eyebrowLabel="Report Sections"
        title="Focus the report"
        description="Jump between KPIs, filters, and the table."
        sections={[...sections]}
        activeSection={activeSection}
        onChange={(sectionId) =>
          setActiveSection(sectionId as AiEffectivenessSectionId)
        }
      />

      {(activeSection === "overview" || activeSection === "all") && (
        <>
          <div className="rounded-[22px] border border-amber-200/80 bg-amber-50/90 px-4 py-4 text-sm text-amber-800 shadow-[0_12px_28px_-24px_rgba(245,158,11,0.65)]">
            <span className="font-semibold">Modeled.</span> Current payment, onboarding, and support data.
          </div>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              return (
                <article
                  key={metric.label}
                  className={`rounded-[26px] border p-5 shadow-[0_24px_50px_-36px_rgba(15,23,42,0.24)] ${metric.accentClass}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${metric.iconClass}`}>
                      <Icon size={20} />
                    </div>
                    <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-500 shadow-sm">
                      Live
                    </span>
                  </div>
                  <p className="mt-5 text-sm font-medium text-slate-500">{metric.label}</p>
                  <p className="mt-3 text-[2rem] font-semibold leading-none tracking-tight text-slate-950">
                    {metric.value}
                  </p>
                  <p className="mt-4 text-sm leading-6 text-slate-500">{metric.note}</p>
                </article>
              );
            })}
          </section>
        </>
      )}

      {(activeSection === "controls" || activeSection === "all") && (
        <section className="surface-card p-6 md:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
              <Filter size={18} />
            </div>
            <div>
              <span className="eyebrow-label">Controls</span>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">Filters</h3>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Scope</span>
              <select
                value={filters.scope}
                onChange={(event) => updateFilter("scope", event.target.value as AiEffectivenessScope)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
              >
                {scopeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Dimension</span>
              <select
                value={filters.dimension}
                onChange={(event) =>
                  updateFilter("dimension", event.target.value as AiEffectivenessDimension)
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
              >
                {dimensionOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Attribution window</span>
              <select
                value={filters.attributionWindow}
                onChange={(event) =>
                  updateFilter(
                    "attributionWindow",
                    event.target.value as AiAttributionWindow
                  )
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
              >
                {attributionOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Currency</span>
              <input
                value={filters.currency}
                onChange={(event) => updateFilter("currency", event.target.value.toUpperCase())}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Start date</span>
              <input
                type="date"
                value={filters.startDate}
                onChange={(event) => updateFilter("startDate", event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">End date</span>
              <input
                type="date"
                value={filters.endDate}
                onChange={(event) => updateFilter("endDate", event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-slate-400"
              />
            </label>
          </div>
        </section>
      )}

      {(activeSection === "breakdown" || activeSection === "all") && (
        <section className="surface-card overflow-hidden p-0">
        <div className="flex flex-col gap-4 border-b border-slate-200/70 px-6 py-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow-label">Breakdown</span>
              <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                Effectiveness by {filters.dimension.toLowerCase()}
              </h3>
            <p className="mt-2 text-sm text-slate-500">Current rollup.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="surface-chip">{filters.scope}</span>
            <span className="surface-chip">{filters.attributionWindow}</span>
            <span className="surface-chip">{filters.currency}</span>
          </div>
        </div>

        {dataset.empty ? (
          <div className="border-t border-dashed border-slate-200 px-6 py-12 text-center text-sm text-slate-500">
            No data for these filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                <tr>
                  <th className="px-6 py-4">Value</th>
                  <th className="px-4 py-4">Actions</th>
                  <th className="px-4 py-4">Payments</th>
                  <th className="px-4 py-4">Full / Partial</th>
                  <th className="px-4 py-4">Revenue</th>
                  <th className="px-4 py-4">Cost</th>
                  <th className="px-4 py-4">Rev / Action</th>
                  <th className="px-4 py-4">Effective</th>
                  <th className="px-6 py-4">ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 bg-white/70">
                {dataset.rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-5">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{row.label}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {row.attributedPayments} attributed payments
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-5 text-sm font-semibold text-slate-900">
                      {row.actions.toLocaleString()}
                    </td>
                    <td className="px-4 py-5 text-sm text-slate-700">
                      {row.attributedPayments.toLocaleString()}
                    </td>
                    <td className="px-4 py-5 text-sm text-slate-700">
                      {row.fullCount} / {row.partialCount}
                    </td>
                    <td className="px-4 py-5 text-sm font-semibold text-emerald-700">
                      {formatCurrency(row.revenue)}
                    </td>
                    <td className="px-4 py-5 text-sm text-slate-700">
                      {formatCurrency(row.cost)}
                    </td>
                    <td className="px-4 py-5 text-sm text-slate-700">
                      {formatCurrency(row.revenuePerAction)}
                    </td>
                    <td className="px-4 py-5 text-sm text-slate-700">{row.effectiveRate}%</td>
                    <td className="px-6 py-5 text-sm font-semibold text-slate-900">
                      {formatRoi(row.roi)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </section>
      )}
    </div>
  );
}
