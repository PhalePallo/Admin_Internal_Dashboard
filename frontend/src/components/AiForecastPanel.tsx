import { useEffect, useState } from "react";
import {
  BrainCircuit,
  Loader2,
  RefreshCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  getAiPortfolioForecast,
  type AiPortfolioForecastContext,
  type AiPortfolioForecastResponse,
} from "../utils/api";

interface AiForecastPanelProps {
  context: AiPortfolioForecastContext | null;
}

const urgencyStyles = {
  low: "bg-slate-100 text-slate-700",
  medium: "bg-amber-50 text-amber-700",
  high: "bg-rose-50 text-rose-700",
} as const;

const confidenceStyles = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-sky-50 text-sky-700",
  high: "bg-emerald-50 text-emerald-700",
} as const;

const trendStyles = {
  up: {
    chip: "bg-emerald-50 text-emerald-700",
    icon: TrendingUp,
  },
  down: {
    chip: "bg-rose-50 text-rose-700",
    icon: TrendingDown,
  },
  flat: {
    chip: "bg-slate-100 text-slate-700",
    icon: RefreshCcw,
  },
} as const;

const outlookTone = {
  Positive:
    "border-emerald-100/80 bg-[linear-gradient(135deg,rgba(220,252,231,0.98)_0%,rgba(255,255,255,0.94)_54%,rgba(209,250,229,0.84)_100%)]",
  Watch:
    "border-amber-100/80 bg-[linear-gradient(135deg,rgba(255,247,237,0.98)_0%,rgba(255,255,255,0.94)_54%,rgba(254,249,195,0.82)_100%)]",
  Critical:
    "border-rose-100/80 bg-[linear-gradient(135deg,rgba(255,228,230,0.98)_0%,rgba(255,255,255,0.94)_54%,rgba(254,205,211,0.82)_100%)]",
} as const;

const getErrorMessage = (error: unknown) => {
  if (!(error instanceof Error)) {
    return "Unable to load AI insight right now.";
  }

  const message = error.message.toLowerCase();

  if (
    message.includes("network") ||
    message.includes("failed to fetch") ||
    message.includes("load failed")
  ) {
    return "Unable to load AI insight right now. Try again in a moment.";
  }

  return "Unable to load AI insight right now.";
};

const getSourceStatus = (forecast: AiPortfolioForecastResponse) => {
  if (forecast.source.mode === "ai") {
    return {
      badgeLabel: "AI live",
      summary: "Live AI forecast is active.",
      detail: "Latest outlook generated from current portfolio behavior.",
      technicalDetail: null as string | null,
    };
  }

  if (!forecast.source.providerConfigured) {
    return {
      badgeLabel: "Rules-based",
      summary: "Showing the built-in forecast.",
      detail: "AI can be added later without changing this dashboard view.",
      technicalDetail: null as string | null,
    };
  }

  const rawMessage = forecast.source.message.trim();
  const normalizedMessage = rawMessage.toLowerCase();

  if (
    normalizedMessage.includes("retried") ||
    normalizedMessage.includes("503") ||
    normalizedMessage.includes("unavailable") ||
    normalizedMessage.includes("high demand")
  ) {
    return {
      badgeLabel: "Fallback active",
      summary: "AI is busy right now. Showing the fallback forecast.",
      detail: "The system retried automatically before switching to the rules-based view.",
      technicalDetail: rawMessage,
    };
  }

  return {
    badgeLabel: "Fallback active",
    summary: "AI is temporarily unavailable. Showing the fallback forecast.",
    detail: "Refresh again in a moment to try the live AI path.",
    technicalDetail: rawMessage,
  };
};

export default function AiForecastPanel({ context }: AiForecastPanelProps) {
  const [forecast, setForecast] = useState<AiPortfolioForecastResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const serializedContext = context ? JSON.stringify(context) : "";
  const sourceStatus = forecast ? getSourceStatus(forecast) : null;

  useEffect(() => {
    if (!serializedContext) {
      setForecast(null);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    const nextContext = JSON.parse(serializedContext) as AiPortfolioForecastContext;

    const loadForecast = async () => {
      setLoading(true);
      setError(null);

      try {
        const nextForecast = await getAiPortfolioForecast(nextContext);

        if (!active) {
          return;
        }

        setForecast(nextForecast);
      } catch (nextError) {
        if (!active) {
          return;
        }

        setError(getErrorMessage(nextError));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadForecast();

    return () => {
      active = false;
    };
  }, [refreshNonce, serializedContext]);

  return (
    <section className="surface-card p-6 md:p-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <span className="eyebrow-label">AI Decision Support</span>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
            Forecasts and recommended next moves
          </h2>
          <p className="mt-2 section-copy">Current outlook and next moves.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRefreshNonce((value) => value + 1)}
            className="surface-chip gap-2 transition-colors hover:border-slate-300 hover:text-slate-700"
            disabled={!serializedContext || loading}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
            Refresh insight
          </button>
          {forecast && (
            <span
              className={`surface-chip gap-2 ${
                forecast.source.mode === "ai"
                  ? "border-emerald-100/80 bg-emerald-50/90 text-emerald-700"
                  : "border-slate-200/80 bg-slate-100/90 text-slate-700"
              }`}
            >
              {forecast.source.mode === "ai" ? (
                <Sparkles size={14} />
              ) : (
                <BrainCircuit size={14} />
              )}
              {sourceStatus?.badgeLabel}
            </span>
          )}
        </div>
      </div>

      {!context && (
        <div className="surface-panel mt-6 border-dashed px-4 py-8 text-center text-sm text-slate-500">
          Waiting for dashboard data.
        </div>
      )}

      {context && loading && !forecast && (
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
          <div className="surface-panel animate-pulse p-6">
            <div className="h-3 w-24 rounded-full bg-slate-200" />
            <div className="mt-4 h-10 w-2/3 rounded-2xl bg-slate-200" />
            <div className="mt-4 h-4 w-full rounded-full bg-slate-200" />
            <div className="mt-2 h-4 w-5/6 rounded-full bg-slate-200" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {[0, 1, 2].map((item) => (
              <div key={item} className="surface-panel animate-pulse p-5">
                <div className="h-3 w-20 rounded-full bg-slate-200" />
                <div className="mt-3 h-8 w-2/3 rounded-2xl bg-slate-200" />
                <div className="mt-4 h-4 w-full rounded-full bg-slate-200" />
                <div className="mt-2 h-4 w-4/5 rounded-full bg-slate-200" />
              </div>
            ))}
          </div>
        </div>
      )}

      {error && !forecast && (
        <div className="mt-6 rounded-[22px] border border-rose-100/80 bg-rose-50/80 px-4 py-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {forecast && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
            <div className={`rounded-[30px] border p-6 shadow-[0_20px_45px_-36px_rgba(15,23,42,0.25)] ${outlookTone[forecast.outlook.label]}`}>
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <span className="eyebrow-label">Outlook</span>
                  <h3 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                    {forecast.outlook.label}
                  </h3>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                    {forecast.outlook.summary}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 md:min-w-[15rem]">
                  <div className="rounded-[20px] border border-white/70 bg-white/72 px-4 py-4">
                    <p className="eyebrow-label">Window</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {forecast.outlook.forecastWindow}
                    </p>
                  </div>
                  <div className="rounded-[20px] border border-white/70 bg-white/72 px-4 py-4">
                    <p className="eyebrow-label">Confidence</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {forecast.outlook.confidence}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-[24px] border border-white/70 bg-white/68 p-5">
                <p className="text-sm leading-7 text-slate-600">{forecast.narrative}</p>
              </div>
            </div>

            <div className="grid gap-3">
              {forecast.forecasts.map((item) => {
                const TrendIcon = trendStyles[item.trend].icon;

                return (
                  <article key={item.title} className="surface-panel p-5 md:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-1 text-xs text-slate-400">Current: {item.current}</p>
                      </div>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${trendStyles[item.trend].chip}`}>
                        <TrendIcon size={12} />
                        {item.trend}
                      </span>
                    </div>

                    <p className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">
                      {item.forecast}
                    </p>
                    <p className="mt-2 text-sm font-medium text-slate-600">{item.change}</p>
                    <p className="mt-4 text-sm leading-6 text-slate-500">{item.basis}</p>

                    <div className="mt-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${confidenceStyles[item.confidence]}`}>
                        {item.confidence} confidence
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            {forecast.decisions.map((decision) => (
              <article key={decision.title} className="surface-card p-5 md:p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${urgencyStyles[decision.urgency]}`}>
                    {decision.urgency} urgency
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    {decision.owner}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">
                  {decision.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-500">
                  {decision.rationale}
                </p>

                <div className="mt-5 rounded-[20px] border border-slate-200/80 bg-slate-50/80 p-4">
                  <p className="eyebrow-label">Recommended action</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">
                    {decision.action}
                  </p>
                </div>

                <p className="mt-4 text-sm font-medium text-slate-600">
                  Expected impact: {decision.expectedImpact}
                </p>
              </article>
            ))}
          </div>

          <div className="flex flex-col gap-2 rounded-[22px] border border-slate-200/80 bg-slate-50/80 px-4 py-4 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-medium text-slate-700">{sourceStatus?.summary}</p>
              {sourceStatus?.detail && (
                <p className="mt-1 text-xs text-slate-500">{sourceStatus.detail}</p>
              )}
              {sourceStatus?.technicalDetail && (
                <details className="mt-2 text-xs text-slate-400">
                  <summary className="cursor-pointer select-none font-medium text-slate-500">
                    Technical detail
                  </summary>
                  <p className="mt-2 max-w-3xl leading-6">
                    {sourceStatus.technicalDetail}
                  </p>
                </details>
              )}
            </div>
            <span>
              Generated {new Date(forecast.generatedAt).toLocaleString()}
            </span>
          </div>

          {error && (
            <div className="rounded-[22px] border border-amber-100/80 bg-amber-50/80 px-4 py-4 text-sm text-amber-700">
              {error}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
