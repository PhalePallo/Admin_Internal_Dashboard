type InsightMode = "heuristic" | "ai";
type ConfidenceLevel = "low" | "medium" | "high";
type OutlookLabel = "Positive" | "Watch" | "Critical";
type DecisionUrgency = "low" | "medium" | "high";
type AiProvider = "google-gemini-api" | "openai-compatible";

export interface AiPortfolioForecastContext {
  totals: {
    schools: number;
    activeSchools: number;
    trialSchools: number;
    suspendedSchools: number;
    learnerLinkedSchools: number;
    billingLearners: number;
    paymentRecords: number;
    supportTickets: number;
  };
  onboarding: {
    completedCount: number;
    completedTrend: number;
    completedWindowCount: number;
    pipelineCount: number;
    inProgressCount: number;
    stalledCount: number;
  };
  collections: {
    todayTotal: number;
    weekTotal: number;
    monthTotal: number;
    monthTrend: number;
    successRate: number;
    failureRate: number;
    successfulCount: number;
    failedCount: number;
    pendingCount: number;
    overdueCount: number;
  };
  support: {
    totalTickets: number;
    openCount: number;
    pendingCount: number;
    resolvedCount: number;
    closedCount: number;
  };
  monthlyIntake: Array<{
    label: string;
    count: number;
  }>;
}

export interface AiForecastItem {
  title: string;
  current: string;
  forecast: string;
  change: string;
  confidence: ConfidenceLevel;
  basis: string;
  trend: "up" | "down" | "flat";
}

export interface AiDecisionItem {
  title: string;
  urgency: DecisionUrgency;
  owner: string;
  action: string;
  rationale: string;
  expectedImpact: string;
}

export interface AiPortfolioForecastResponse {
  generatedAt: string;
  source: {
    mode: InsightMode;
    providerConfigured: boolean;
    model: string | null;
    message: string;
  };
  outlook: {
    label: OutlookLabel;
    summary: string;
    forecastWindow: string;
    confidence: ConfidenceLevel;
  };
  narrative: string;
  forecasts: AiForecastItem[];
  decisions: AiDecisionItem[];
}

export type AiHealthStatus = "healthy" | "degraded" | "not_configured";

export interface AiHealthCheckResponse {
  checkedAt: string;
  status: AiHealthStatus;
  provider: {
    name: AiProvider;
    configured: boolean;
    model: string | null;
  };
  probe: {
    attempted: boolean;
    reachable: boolean;
    usingLiveProvider: boolean;
    latencyMs: number | null;
    providerStatus: number | null;
    message: string;
  };
  fallback: {
    available: true;
    active: boolean;
  };
}

const FORECAST_CACHE_TTL_MS = 5 * 60 * 1000;
const AI_REQUEST_TIMEOUT_MS = 30 * 1000;
const AI_HEALTH_PROBE_TIMEOUT_MS = 10 * 1000;
const AI_PROVIDER_MAX_ATTEMPTS = 3;
const AI_PROVIDER_RETRY_BASE_DELAY_MS = 1200;
const AI_PROVIDER_RETRY_MAX_DELAY_MS = 5000;
const forecastCache = new Map<
  string,
  {
    expiresAt: number;
    value: AiPortfolioForecastResponse;
  }
>();
const currencyFormatter = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const asString = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : "";

const formatCurrency = (value: number) => currencyFormatter.format(Math.max(value, 0));
const formatPercent = (value: number) => `${Math.round(value)}%`;

const getUrgencyWeight = (urgency: DecisionUrgency) =>
  urgency === "high" ? 3 : urgency === "medium" ? 2 : 1;

const createCacheKey = (
  context: AiPortfolioForecastContext,
  config: ReturnType<typeof getAiConfig>
) =>
  JSON.stringify({
    context,
    provider: config.provider,
    model: config.model,
    baseUrl: config.baseUrl,
    configured: config.configured,
  });

const pruneExpiredCacheEntries = () => {
  const now = Date.now();

  forecastCache.forEach((entry, key) => {
    if (entry.expiresAt <= now) {
      forecastCache.delete(key);
    }
  });
};

const getCachedForecast = (cacheKey: string) => {
  const cached = forecastCache.get(cacheKey);

  if (!cached) {
    return null;
  }

  if (cached.expiresAt <= Date.now()) {
    forecastCache.delete(cacheKey);
    return null;
  }

  return cached.value;
};

const setCachedForecast = (
  cacheKey: string,
  value: AiPortfolioForecastResponse
) => {
  if (forecastCache.size > 50) {
    pruneExpiredCacheEntries();
  }

  forecastCache.set(cacheKey, {
    expiresAt: Date.now() + FORECAST_CACHE_TTL_MS,
    value,
  });
};

class AiProviderRequestError extends Error {
  status: number | null;
  retryable: boolean;
  retryAfterMs: number | null;
  latencyMs: number | null;

  constructor(
    message: string,
    options?: {
      status?: number | null;
      retryable?: boolean;
      retryAfterMs?: number | null;
      latencyMs?: number | null;
    }
  ) {
    super(message);
    this.name = "AiProviderRequestError";
    this.status = options?.status ?? null;
    this.retryable = options?.retryable ?? false;
    this.retryAfterMs = options?.retryAfterMs ?? null;
    this.latencyMs = options?.latencyMs ?? null;
  }
}

const wait = (delayMs: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, delayMs);
  });

const getRetryAfterDelayMs = (headerValue: string | null) => {
  if (!headerValue) {
    return null;
  }

  const seconds = Number(headerValue);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }

  const timestamp = Date.parse(headerValue);

  if (!Number.isFinite(timestamp)) {
    return null;
  }

  return Math.max(timestamp - Date.now(), 0);
};

const isRetryableStatusCode = (status: number) =>
  [408, 429, 500, 502, 503, 504].includes(status);

const isRetryableProviderError = (error: unknown) => {
  if (error instanceof AiProviderRequestError) {
    return error.retryable;
  }

  return error instanceof TypeError;
};

const getRetryDelayMs = (attempt: number, error: unknown) => {
  if (error instanceof AiProviderRequestError && error.retryAfterMs !== null) {
    return clamp(error.retryAfterMs, 0, AI_PROVIDER_RETRY_MAX_DELAY_MS);
  }

  const exponentialDelay = Math.min(
    AI_PROVIDER_RETRY_BASE_DELAY_MS * 2 ** (attempt - 1),
    AI_PROVIDER_RETRY_MAX_DELAY_MS
  );
  const jitter = Math.floor(Math.random() * 250);

  return exponentialDelay + jitter;
};

const withAiProviderRetries = async <T>(operation: () => Promise<T>) => {
  let lastError: unknown = null;
  let attemptsMade = 0;

  for (let attempt = 1; attempt <= AI_PROVIDER_MAX_ATTEMPTS; attempt += 1) {
    attemptsMade = attempt;

    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (
        attempt >= AI_PROVIDER_MAX_ATTEMPTS ||
        !isRetryableProviderError(error)
      ) {
        break;
      }

      await wait(getRetryDelayMs(attempt, error));
    }
  }

  if (lastError instanceof Error && attemptsMade > 1) {
    throw new Error(
      `${lastError.message} Retried ${attemptsMade} times with backoff before falling back.`
    );
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("AI provider request failed before a valid response was returned.");
};

const getAiConfig = () => {
  const provider =
    (process.env.AI_PROVIDER?.trim() as AiProvider | undefined) ||
    (process.env.GEMINI_API_KEY?.trim()
      ? "google-gemini-api"
      : "openai-compatible");

  if (provider === "google-gemini-api") {
    const apiKey =
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.AI_API_KEY?.trim() ||
      "";
    const model =
      process.env.GEMINI_MODEL?.trim() ||
      process.env.GOOGLE_GEMINI_MODEL?.trim() ||
      process.env.GOOGLE_VERTEX_MODEL?.trim() ||
      process.env.AI_MODEL?.trim() ||
      "gemini-2.5-flash";
    const baseUrl = (
      process.env.GEMINI_API_BASE_URL?.trim() ||
      process.env.GOOGLE_GEMINI_API_BASE_URL?.trim() ||
      process.env.GOOGLE_VERTEX_API_BASE_URL?.trim() ||
      process.env.AI_API_BASE_URL?.trim() ||
      "https://generativelanguage.googleapis.com"
    ).replace(/\/$/, "");

    return {
      provider,
      apiKey,
      model,
      baseUrl,
      configured: apiKey.length > 0 && model.length > 0,
    };
  }

  const apiKey = process.env.AI_API_KEY?.trim() || "";
  const model = process.env.AI_MODEL?.trim() || "";
  const baseUrl = (
    process.env.AI_API_BASE_URL?.trim() || "https://api.openai.com/v1"
  ).replace(/\/$/, "");

  return {
    provider,
    apiKey,
    model,
    baseUrl,
    configured: apiKey.length > 0 && model.length > 0,
  };
};

const getProviderMetadata = (config: ReturnType<typeof getAiConfig>) => ({
  name: config.provider,
  configured: config.configured,
  model: config.configured ? config.model : null,
});

export const isAiPortfolioForecastContext = (
  value: unknown
): value is AiPortfolioForecastContext => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const totals = candidate.totals as Record<string, unknown> | undefined;
  const onboarding = candidate.onboarding as Record<string, unknown> | undefined;
  const collections = candidate.collections as Record<string, unknown> | undefined;
  const support = candidate.support as Record<string, unknown> | undefined;
  const monthlyIntake = candidate.monthlyIntake;

  return Boolean(
    totals &&
      onboarding &&
      collections &&
      support &&
      Array.isArray(monthlyIntake) &&
      typeof totals.schools === "number" &&
      typeof onboarding.completedCount === "number" &&
      typeof collections.monthTotal === "number" &&
      typeof support.totalTickets === "number"
  );
};

const buildHeuristicForecast = (
  context: AiPortfolioForecastContext,
  sourceMessage: string
): AiPortfolioForecastResponse => {
  const totalSchools = Math.max(context.totals.schools, 1);
  const activeSchoolRate = (context.totals.activeSchools / totalSchools) * 100;
  const learnerCoverageRate =
    (context.totals.learnerLinkedSchools / totalSchools) * 100;
  const stalledPipelineRate =
    context.onboarding.pipelineCount > 0
      ? (context.onboarding.stalledCount / context.onboarding.pipelineCount) * 100
      : 0;
  const supportBacklog = context.support.openCount + context.support.pendingCount;
  const resolutionRate =
    context.support.totalTickets > 0
      ? ((context.support.resolvedCount + context.support.closedCount) /
          context.support.totalTickets) *
        100
      : 0;
  const intakeTotal = context.monthlyIntake.reduce(
    (sum, item) => sum + item.count,
    0
  );
  const averageMonthlyIntake =
    context.monthlyIntake.length > 0
      ? intakeTotal / context.monthlyIntake.length
      : 0;
  const projectedGoLives = Math.max(
    Math.round(
      (context.onboarding.completedWindowCount || averageMonthlyIntake || 1) *
        (1 + clamp(context.onboarding.completedTrend / 100, -0.35, 0.35)) *
        (1 - clamp(stalledPipelineRate / 100, 0, 0.35))
    ),
    0
  );
  const projectedCollections = Math.max(
    Math.round(
      context.collections.monthTotal *
        (1 +
          clamp(context.collections.monthTrend / 100, -0.18, 0.2) +
          clamp((context.collections.successRate - 70) / 250, -0.1, 0.12) +
          clamp((learnerCoverageRate - 65) / 500, -0.06, 0.06) -
          clamp(stalledPipelineRate / 400, 0, 0.1))
    ),
    0
  );
  const projectedSupportBacklog = Math.max(
    Math.round(
      supportBacklog *
        (1 +
          clamp(stalledPipelineRate / 180, 0, 0.18) +
          (context.collections.successRate < 70 ? 0.08 : -0.03) -
          (resolutionRate > 75 ? 0.08 : 0))
    ),
    0
  );

  let healthScore = 0;
  healthScore += activeSchoolRate >= 65 ? 2 : activeSchoolRate >= 45 ? 1 : -1;
  healthScore +=
    context.collections.successRate >= 80
      ? 2
      : context.collections.successRate >= 65
      ? 1
      : -2;
  healthScore += stalledPipelineRate >= 40 ? -2 : stalledPipelineRate >= 20 ? -1 : 1;
  healthScore += learnerCoverageRate >= 80 ? 1 : learnerCoverageRate >= 60 ? 0 : -1;
  healthScore += resolutionRate >= 75 ? 1 : resolutionRate >= 55 ? 0 : -1;

  const outlookLabel: OutlookLabel =
    healthScore >= 3 ? "Positive" : healthScore >= 0 ? "Watch" : "Critical";
  const confidence: ConfidenceLevel =
    context.totals.schools >= 5 &&
    context.totals.paymentRecords > 0 &&
    context.monthlyIntake.length >= 3
      ? "medium"
      : "low";
  const decisionCandidates: AiDecisionItem[] = [];

  if (stalledPipelineRate >= 30 || context.onboarding.stalledCount >= 3) {
    decisionCandidates.push({
      title: "Recover stalled trials before they harden into churn",
      urgency: "high",
      owner: "Sales / Onboarding",
      action:
        "Review stalled schools this week, assign owners, and force a next-step date for each account.",
      rationale: `${context.onboarding.stalledCount} trial schools are stalled, which is ${formatPercent(
        stalledPipelineRate
      )} of the current pipeline.`,
      expectedImpact:
        "Improves short-term onboarding conversion and reduces trial leakage.",
    });
  }

  if (
    context.collections.successRate < 75 ||
    context.collections.pendingCount + context.collections.overdueCount >= 5
  ) {
    decisionCandidates.push({
      title: "Tighten collections recovery for at-risk accounts",
      urgency:
        context.collections.successRate < 65 ||
        context.collections.overdueCount >= 5
          ? "high"
          : "medium",
      owner: "Finance",
      action:
        "Prioritize overdue and pending accounts, and run a targeted recovery pass on payment follow-ups.",
      rationale: `${context.collections.pendingCount + context.collections.overdueCount} payment records are pending or overdue, with a ${formatPercent(
        context.collections.successRate
      )} success rate.`,
      expectedImpact:
        "Protects the next 30 days of cash flow and reduces preventable revenue loss.",
    });
  }

  if (learnerCoverageRate < 75) {
    decisionCandidates.push({
      title: "Close learner linkage gaps across the portfolio",
      urgency: learnerCoverageRate < 55 ? "high" : "medium",
      owner: "Operations",
      action:
        "Focus on school-to-learner linkage cleanup so more accounts contribute to billing and behavioral signals.",
      rationale: `${context.totals.learnerLinkedSchools} of ${context.totals.schools} schools are learner-linked.`,
      expectedImpact:
        "Raises reporting quality and strengthens the reliability of future forecasts.",
    });
  }

  if (supportBacklog >= 8 || resolutionRate < 65) {
    decisionCandidates.push({
      title: "Protect support capacity before backlog spills over",
      urgency: supportBacklog >= 12 || resolutionRate < 55 ? "high" : "medium",
      owner: "Customer Service",
      action:
        "Rebalance open and pending tickets, especially for accounts already showing onboarding or payment risk.",
      rationale: `${supportBacklog} tickets are still open or pending, with a ${formatPercent(
        resolutionRate
      )} resolution rate.`,
      expectedImpact:
        "Prevents customer friction from compounding operational and revenue issues.",
    });
  }

  if (decisionCandidates.length === 0) {
    decisionCandidates.push(
      {
        title: "Lean into the healthiest onboarding segments",
        urgency: "low",
        owner: "Sales / Growth",
        action:
          "Use the current conversion baseline to move faster on similar accounts and replicate the best onboarding motions.",
        rationale:
          "Core portfolio signals are stable enough to shift attention from recovery into acceleration.",
        expectedImpact:
          "Supports measured expansion without adding avoidable operational stress.",
      },
      {
        title: "Keep collections consistency high",
        urgency: "low",
        owner: "Finance",
        action:
          "Maintain the current payment follow-up rhythm and monitor any emerging pending clusters.",
        rationale:
          "Collections performance is not the main constraint right now, so consistency matters more than intervention.",
        expectedImpact:
          "Preserves cash flow while allowing teams to focus on growth and service quality.",
      },
      {
        title: "Refresh the forecast after the next intake cycle",
        urgency: "low",
        owner: "Operations",
        action:
          "Review this decision board after the next material school intake or support change.",
        rationale:
          "The current posture is stable, but forecast quality improves when it is recalibrated against fresh behavior.",
        expectedImpact:
          "Keeps the planning layer current without unnecessary churn.",
      }
    );
  }

  const decisions = decisionCandidates
    .sort(
      (left, right) =>
        getUrgencyWeight(right.urgency) - getUrgencyWeight(left.urgency)
    )
    .slice(0, 3);

  const forecasts: AiForecastItem[] = [
    {
      title: "Go-lives next 30 days",
      current: `${context.onboarding.completedWindowCount} recently completed`,
      forecast: `${projectedGoLives} expected completions`,
      change: `${projectedGoLives - context.onboarding.completedWindowCount >= 0 ? "+" : ""}${projectedGoLives - context.onboarding.completedWindowCount} vs recent window`,
      confidence,
      basis:
        "Uses recent onboarding completions, momentum, and stalled-pipeline drag.",
      trend:
        projectedGoLives > context.onboarding.completedWindowCount
          ? "up"
          : projectedGoLives < context.onboarding.completedWindowCount
          ? "down"
          : "flat",
    },
    {
      title: "Collections next 30 days",
      current: formatCurrency(context.collections.monthTotal),
      forecast: formatCurrency(projectedCollections),
      change: `${projectedCollections >= context.collections.monthTotal ? "+" : ""}${formatCurrency(
        Math.abs(projectedCollections - context.collections.monthTotal)
      )} vs current monthly pace`,
      confidence,
      basis:
        "Anchored on current collection pace, payment success, learner coverage, and pipeline quality.",
      trend:
        projectedCollections > context.collections.monthTotal
          ? "up"
          : projectedCollections < context.collections.monthTotal
          ? "down"
          : "flat",
    },
    {
      title: "Support workload next 30 days",
      current: `${supportBacklog} open / pending`,
      forecast: `${projectedSupportBacklog} likely active`,
      change: `${projectedSupportBacklog - supportBacklog >= 0 ? "+" : ""}${projectedSupportBacklog - supportBacklog} cases`,
      confidence,
      basis:
        "Combines current support pressure with onboarding friction and payment-health signals.",
      trend:
        projectedSupportBacklog > supportBacklog
          ? "up"
          : projectedSupportBacklog < supportBacklog
          ? "down"
          : "flat",
    },
  ];

  const summary =
    outlookLabel === "Positive"
      ? "Portfolio behavior is healthy enough to prioritize acceleration, with the main gains coming from keeping conversions and collections steady."
      : outlookLabel === "Watch"
      ? "The portfolio is stable but exposed to avoidable drag from a few weak behavioral signals that should be handled before they compound."
      : "Current behavior points to near-term operational and revenue pressure, so intervention should focus on the riskiest accounts first.";

  return {
    generatedAt: new Date().toISOString(),
    source: {
      mode: "heuristic",
      providerConfigured: getAiConfig().configured,
      model: getAiConfig().configured ? getAiConfig().model : null,
      message: sourceMessage,
    },
    outlook: {
      label: outlookLabel,
      summary,
      forecastWindow: "Next 30 days",
      confidence,
    },
    narrative: `Active school share is ${formatPercent(
      activeSchoolRate
    )}, learner coverage is ${formatPercent(
      learnerCoverageRate
    )}, and collections are converting at ${formatPercent(
      context.collections.successRate
    )}. ${summary}`,
    forecasts,
    decisions,
  };
};

const getMessageContent = (value: unknown) => {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") {
          return part;
        }

        if (
          part &&
          typeof part === "object" &&
          "text" in part &&
          typeof (part as { text?: unknown }).text === "string"
        ) {
          return (part as { text: string }).text;
        }

        return "";
      })
      .join("\n");
  }

  return "";
};

const extractJsonObject = (value: string) => {
  const firstBrace = value.indexOf("{");
  const lastBrace = value.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("AI response did not include a JSON object.");
  }

  return value.slice(firstBrace, lastBrace + 1);
};

const sanitizeConfidence = (value: unknown, fallback: ConfidenceLevel) => {
  if (value === "low" || value === "medium" || value === "high") {
    return value;
  }

  return fallback;
};

const sanitizeOutlookLabel = (value: unknown, fallback: OutlookLabel) => {
  if (value === "Positive" || value === "Watch" || value === "Critical") {
    return value;
  }

  return fallback;
};

const sanitizeTrend = (value: unknown, fallback: AiForecastItem["trend"]) => {
  if (value === "up" || value === "down" || value === "flat") {
    return value;
  }

  return fallback;
};

const sanitizeUrgency = (value: unknown, fallback: DecisionUrgency) => {
  if (value === "low" || value === "medium" || value === "high") {
    return value;
  }

  return fallback;
};

const mergeAiResponseWithFallback = (
  candidate: unknown,
  fallback: AiPortfolioForecastResponse,
  model: string
): AiPortfolioForecastResponse => {
  if (!candidate || typeof candidate !== "object") {
    return fallback;
  }

  const record = candidate as Record<string, unknown>;
  const outlookCandidate =
    record.outlook && typeof record.outlook === "object"
      ? (record.outlook as Record<string, unknown>)
      : {};
  const forecastCandidates = Array.isArray(record.forecasts) ? record.forecasts : [];
  const decisionCandidates = Array.isArray(record.decisions) ? record.decisions : [];

  const forecasts = fallback.forecasts.map((item, index) => {
    const candidateItem =
      forecastCandidates[index] && typeof forecastCandidates[index] === "object"
        ? (forecastCandidates[index] as Record<string, unknown>)
        : {};

    return {
      title: asString(candidateItem.title) || item.title,
      current: asString(candidateItem.current) || item.current,
      forecast: asString(candidateItem.forecast) || item.forecast,
      change: asString(candidateItem.change) || item.change,
      confidence: sanitizeConfidence(candidateItem.confidence, item.confidence),
      basis: asString(candidateItem.basis) || item.basis,
      trend: sanitizeTrend(candidateItem.trend, item.trend),
    };
  });

  const decisions = fallback.decisions.map((item, index) => {
    const candidateItem =
      decisionCandidates[index] && typeof decisionCandidates[index] === "object"
        ? (decisionCandidates[index] as Record<string, unknown>)
        : {};

    return {
      title: asString(candidateItem.title) || item.title,
      urgency: sanitizeUrgency(candidateItem.urgency, item.urgency),
      owner: asString(candidateItem.owner) || item.owner,
      action: asString(candidateItem.action) || item.action,
      rationale: asString(candidateItem.rationale) || item.rationale,
      expectedImpact:
        asString(candidateItem.expectedImpact) || item.expectedImpact,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    source: {
      mode: "ai",
      providerConfigured: true,
      model,
      message: "AI-assisted forecast generated from the current dashboard behavior context.",
    },
    outlook: {
      label: sanitizeOutlookLabel(outlookCandidate.label, fallback.outlook.label),
      summary: asString(outlookCandidate.summary) || fallback.outlook.summary,
      forecastWindow:
        asString(outlookCandidate.forecastWindow) || fallback.outlook.forecastWindow,
      confidence: sanitizeConfidence(
        outlookCandidate.confidence,
        fallback.outlook.confidence
      ),
    },
    narrative: asString(record.narrative) || fallback.narrative,
    forecasts,
    decisions,
  };
};

const createAiPrompt = (
  context: AiPortfolioForecastContext,
  fallback: AiPortfolioForecastResponse
) => `
Return JSON only. No markdown.

You are an operations strategist for a school management platform. Analyze the behavior metrics below and produce concise, management-ready forecasting and decision support.

Required JSON shape:
{
  "outlook": {
    "label": "Positive" | "Watch" | "Critical",
    "summary": "string",
    "forecastWindow": "Next 30 days",
    "confidence": "low" | "medium" | "high"
  },
  "narrative": "string",
  "forecasts": [
    {
      "title": "string",
      "current": "string",
      "forecast": "string",
      "change": "string",
      "confidence": "low" | "medium" | "high",
      "basis": "string",
      "trend": "up" | "down" | "flat"
    }
  ],
  "decisions": [
    {
      "title": "string",
      "urgency": "low" | "medium" | "high",
      "owner": "string",
      "action": "string",
      "rationale": "string",
      "expectedImpact": "string"
    }
  ]
}

Rules:
- Keep exactly 3 forecasts and exactly 3 decisions.
- Base the response on the behavior context, not generic advice.
- Keep the tone decisive and concise.
- Do not mention that you are an AI model.
- Use the fallback heuristics as grounding, but improve wording and prioritization if justified.

Behavior context:
${JSON.stringify(context, null, 2)}

Fallback heuristics:
${JSON.stringify(
  {
    outlook: fallback.outlook,
    narrative: fallback.narrative,
    forecasts: fallback.forecasts,
    decisions: fallback.decisions,
  },
  null,
  2
)}
`;

const createAiHealthProbePrompt = () => `
Return JSON only. No markdown.

Required JSON shape:
{
  "status": "ok"
}
`;

const requestOpenAiCompatibleForecast = async ({
  apiKey,
  baseUrl,
  model,
  context,
  fallback,
}: {
  apiKey: string;
  baseUrl: string;
  model: string;
  context: AiPortfolioForecastContext;
  fallback: AiPortfolioForecastResponse;
}) => {
  return withAiProviderRetries(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "You produce structured JSON for executive forecasting and decision support.",
            },
            {
              role: "user",
              content: createAiPrompt(context, fallback),
            },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new AiProviderRequestError(
          `AI provider request failed with ${response.status}: ${errorText.slice(
            0,
            300
          )}`,
          {
            status: response.status,
            retryable: isRetryableStatusCode(response.status),
            retryAfterMs: getRetryAfterDelayMs(
              response.headers.get("retry-after")
            ),
          }
        );
      }

      const payload = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: unknown;
          };
        }>;
      };
      const rawContent = getMessageContent(payload.choices?.[0]?.message?.content);
      const parsed = JSON.parse(extractJsonObject(rawContent));

      return mergeAiResponseWithFallback(parsed, fallback, model);
    } finally {
      clearTimeout(timeout);
    }
  });
};

const requestOpenAiCompatibleHealthProbe = async ({
  apiKey,
  baseUrl,
  model,
}: {
  apiKey: string;
  baseUrl: string;
  model: string;
}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_HEALTH_PROBE_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 16,
        messages: [
          {
            role: "system",
            content: "You produce structured JSON for health checks.",
          },
          {
            role: "user",
            content: createAiHealthProbePrompt(),
          },
        ],
      }),
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      const errorText = await response.text();
      throw new AiProviderRequestError(
        `AI provider health probe failed with ${response.status}: ${errorText.slice(
          0,
          300
        )}`,
        {
          status: response.status,
          retryable: isRetryableStatusCode(response.status),
          retryAfterMs: getRetryAfterDelayMs(response.headers.get("retry-after")),
          latencyMs,
        }
      );
    }

    const payload = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: unknown;
        };
      }>;
    };
    const rawContent = getMessageContent(payload.choices?.[0]?.message?.content);
    JSON.parse(extractJsonObject(rawContent));

    return {
      latencyMs,
      providerStatus: response.status,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `AI provider health probe timed out after ${AI_HEALTH_PROBE_TIMEOUT_MS / 1000} seconds.`
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const getGoogleVertexTextResponse = (payload: unknown) => {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const candidates = (payload as { candidates?: unknown[] }).candidates;

  if (!Array.isArray(candidates) || candidates.length === 0) {
    return "";
  }

  const parts =
    (
      candidates[0] as {
        content?: {
          parts?: Array<{ text?: unknown }>;
        };
      }
    ).content?.parts || [];

  return parts
    .map((part) => (typeof part.text === "string" ? part.text : ""))
    .filter(Boolean)
    .join("\n");
};

const requestGoogleGeminiForecast = async ({
  apiKey,
  baseUrl,
  model,
  context,
  fallback,
}: {
  apiKey: string;
  baseUrl: string;
  model: string;
  context: AiPortfolioForecastContext;
  fallback: AiPortfolioForecastResponse;
}) => {
  return withAiProviderRetries(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(
        `${baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            system_instruction: {
              parts: [
                {
                  text:
                    "You produce structured JSON for executive forecasting and decision support.",
                },
              ],
            },
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: createAiPrompt(context, fallback),
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new AiProviderRequestError(
          `Google Gemini API request failed with ${response.status}: ${errorText.slice(
            0,
            300
          )}`,
          {
            status: response.status,
            retryable: isRetryableStatusCode(response.status),
            retryAfterMs: getRetryAfterDelayMs(
              response.headers.get("retry-after")
            ),
          }
        );
      }

      const payload = await response.json();
      const rawContent = getGoogleVertexTextResponse(payload);

      if (!rawContent) {
        throw new Error(
          "Google Gemini API returned no candidate text. The response may have been blocked or empty."
        );
      }

      const parsed = JSON.parse(extractJsonObject(rawContent));

      return mergeAiResponseWithFallback(parsed, fallback, model);
    } finally {
      clearTimeout(timeout);
    }
  });
};

const requestGoogleGeminiHealthProbe = async ({
  apiKey,
  baseUrl,
  model,
}: {
  apiKey: string;
  baseUrl: string;
  model: string;
}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_HEALTH_PROBE_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    const response = await fetch(
      `${baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [
              {
                text: "You produce structured JSON for health checks.",
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: createAiHealthProbePrompt(),
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
      }
    );
    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      const errorText = await response.text();
      throw new AiProviderRequestError(
        `Google Gemini health probe failed with ${response.status}: ${errorText.slice(
          0,
          300
        )}`,
        {
          status: response.status,
          retryable: isRetryableStatusCode(response.status),
          retryAfterMs: getRetryAfterDelayMs(response.headers.get("retry-after")),
          latencyMs,
        }
      );
    }

    const payload = await response.json();
    const rawContent = getGoogleVertexTextResponse(payload);

    if (!rawContent) {
      throw new Error(
        "Google Gemini health probe returned no candidate text. The response may have been blocked or empty."
      );
    }

    JSON.parse(extractJsonObject(rawContent));

    return {
      latencyMs,
      providerStatus: response.status,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `AI provider health probe timed out after ${AI_HEALTH_PROBE_TIMEOUT_MS / 1000} seconds.`
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

export const getAiHealthStatus = async (): Promise<AiHealthCheckResponse> => {
  const aiConfig = getAiConfig();
  const checkedAt = new Date().toISOString();

  if (!aiConfig.configured) {
    return {
      checkedAt,
      status: "not_configured",
      provider: getProviderMetadata(aiConfig),
      probe: {
        attempted: false,
        reachable: false,
        usingLiveProvider: false,
        latencyMs: null,
        providerStatus: null,
        message:
          "AI provider credentials are missing, so the backend will use built-in forecasting heuristics.",
      },
      fallback: {
        available: true,
        active: true,
      },
    };
  }

  try {
    const probe =
      aiConfig.provider === "google-gemini-api"
        ? await requestGoogleGeminiHealthProbe({
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
          })
        : await requestOpenAiCompatibleHealthProbe({
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
          });

    return {
      checkedAt,
      status: "healthy",
      provider: getProviderMetadata(aiConfig),
      probe: {
        attempted: true,
        reachable: true,
        usingLiveProvider: true,
        latencyMs: probe.latencyMs,
        providerStatus: probe.providerStatus,
        message: "AI provider responded successfully to the health probe.",
      },
      fallback: {
        available: true,
        active: false,
      },
    };
  } catch (error) {
    return {
      checkedAt,
      status: "degraded",
      provider: getProviderMetadata(aiConfig),
      probe: {
        attempted: true,
        reachable: false,
        usingLiveProvider: false,
        latencyMs:
          error instanceof AiProviderRequestError ? error.latencyMs : null,
        providerStatus:
          error instanceof AiProviderRequestError ? error.status : null,
        message:
          error instanceof Error
            ? `AI provider probe failed, so the backend will fall back to built-in heuristics. ${error.message}`
            : "AI provider probe failed, so the backend will fall back to built-in heuristics.",
      },
      fallback: {
        available: true,
        active: true,
      },
    };
  }
};

export const generateAiPortfolioForecast = async (
  context: AiPortfolioForecastContext
): Promise<AiPortfolioForecastResponse> => {
  const aiConfig = getAiConfig();
  const cacheKey = createCacheKey(context, aiConfig);
  const cached = getCachedForecast(cacheKey);

  if (cached) {
    return cached;
  }

  const heuristic = buildHeuristicForecast(
    context,
    aiConfig.configured
      ? "Using heuristic forecast while the AI layer prepares or retries analysis."
      : "AI provider not configured, so this board is using built-in forecasting heuristics."
  );

  let response = heuristic;

  if (aiConfig.configured) {
    try {
      response =
        aiConfig.provider === "google-gemini-api"
          ? await requestGoogleGeminiForecast({
              apiKey: aiConfig.apiKey,
              baseUrl: aiConfig.baseUrl,
              model: aiConfig.model,
              context,
              fallback: heuristic,
            })
          : await requestOpenAiCompatibleForecast({
              apiKey: aiConfig.apiKey,
              baseUrl: aiConfig.baseUrl,
              model: aiConfig.model,
              context,
              fallback: heuristic,
            });
    } catch (error) {
      response = {
        ...heuristic,
        source: {
          mode: "heuristic",
          providerConfigured: true,
          model: aiConfig.model,
          message:
            error instanceof Error
              ? `AI provider was unavailable, so the dashboard fell back to built-in heuristics. ${error.message}`
              : "AI provider was unavailable, so the dashboard fell back to built-in heuristics.",
        },
      };
    }
  }

  if (response.source.mode === "ai" || !aiConfig.configured) {
    setCachedForecast(cacheKey, response);
  }

  return response;
};
