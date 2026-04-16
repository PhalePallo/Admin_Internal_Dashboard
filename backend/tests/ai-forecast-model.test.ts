import test from "node:test";
import assert from "node:assert/strict";
import { generateAiPortfolioForecast } from "../src/models/aiForecastModel.ts";

const originalFetch = globalThis.fetch;
const previousAiEnv = {
  provider: process.env.AI_PROVIDER,
  geminiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL,
  geminiBaseUrl: process.env.GEMINI_API_BASE_URL,
};

const sampleContext = {
  totals: {
    schools: 18,
    activeSchools: 11,
    trialSchools: 5,
    suspendedSchools: 2,
    learnerLinkedSchools: 13,
    billingLearners: 462,
    paymentRecords: 174,
    supportTickets: 21,
  },
  onboarding: {
    completedCount: 11,
    completedTrend: 18,
    completedWindowCount: 4,
    pipelineCount: 7,
    inProgressCount: 5,
    stalledCount: 2,
  },
  collections: {
    todayTotal: 7200,
    weekTotal: 45100,
    monthTotal: 184000,
    monthTrend: 9,
    successRate: 81,
    failureRate: 19,
    successfulCount: 122,
    failedCount: 28,
    pendingCount: 24,
    overdueCount: 9,
  },
  support: {
    totalTickets: 21,
    openCount: 5,
    pendingCount: 4,
    resolvedCount: 8,
    closedCount: 4,
  },
  monthlyIntake: [
    { label: "Nov", count: 2 },
    { label: "Dec", count: 3 },
    { label: "Jan", count: 2 },
    { label: "Feb", count: 4 },
    { label: "Mar", count: 3 },
    { label: "Apr", count: 4 },
  ],
};

const restoreEnvValue = (key: string, value: string | undefined) => {
  if (value === undefined) {
    delete process.env[key];
    return;
  }

  process.env[key] = value;
};

const setGeminiEnv = (baseUrlSuffix: string) => {
  process.env.AI_PROVIDER = "google-gemini-api";
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.GEMINI_MODEL = "gemini-2.5-flash";
  process.env.GEMINI_API_BASE_URL = `https://gemini.test/${baseUrlSuffix}`;
};

const retryable503Response = () =>
  new Response(
    JSON.stringify({
      error: {
        code: 503,
        message: "High demand",
        status: "UNAVAILABLE",
      },
    }),
    {
      status: 503,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": "0",
      },
    }
  );

const successfulGeminiResponse = () =>
  new Response(
    JSON.stringify({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  outlook: {
                    label: "Positive",
                    summary: "AI sees improving usage momentum.",
                    forecastWindow: "Next 30 days",
                    confidence: "high",
                  },
                  narrative:
                    "Adoption and collections are moving together, so the portfolio outlook is stable.",
                  forecasts: [
                    {
                      title: "Collections",
                      current: "R184,000",
                      forecast: "R196,000",
                      change: "+7%",
                      confidence: "high",
                      basis: "Strong payment recovery and trial conversion.",
                      trend: "up",
                    },
                    {
                      title: "Activation",
                      current: "11 schools",
                      forecast: "13 schools",
                      change: "+2 schools",
                      confidence: "medium",
                      basis: "Pipeline is active and onboarding completions are rising.",
                      trend: "up",
                    },
                    {
                      title: "Support backlog",
                      current: "9 tickets",
                      forecast: "7 tickets",
                      change: "-2 tickets",
                      confidence: "medium",
                      basis: "Resolution pace is stronger than intake.",
                      trend: "down",
                    },
                  ],
                  decisions: [
                    {
                      title: "Convert high-intent trials",
                      urgency: "high",
                      owner: "Sales",
                      action: "Follow up with stalled schools this week.",
                      rationale: "Trial usage is strong enough to push into activation.",
                      expectedImpact: "Improves active-school count and payment readiness.",
                    },
                    {
                      title: "Prioritize overdue accounts",
                      urgency: "medium",
                      owner: "Finance",
                      action: "Run a targeted collections sweep on overdue schools.",
                      rationale: "Late balances are small enough to recover quickly.",
                      expectedImpact: "Lifts monthly cash flow.",
                    },
                    {
                      title: "Protect support capacity",
                      urgency: "medium",
                      owner: "Operations",
                      action: "Triage open tickets by churn risk.",
                      rationale: "The backlog is manageable if addressed early.",
                      expectedImpact: "Keeps adoption confidence stable.",
                    },
                  ],
                }),
              },
            ],
          },
        },
      ],
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  restoreEnvValue("AI_PROVIDER", previousAiEnv.provider);
  restoreEnvValue("GEMINI_API_KEY", previousAiEnv.geminiKey);
  restoreEnvValue("GEMINI_MODEL", previousAiEnv.geminiModel);
  restoreEnvValue("GEMINI_API_BASE_URL", previousAiEnv.geminiBaseUrl);
});

test("Gemini forecast retries transient 503 errors before succeeding", async () => {
  setGeminiEnv("retry-success");

  let callCount = 0;

  globalThis.fetch = (async () => {
    callCount += 1;

    if (callCount < 3) {
      return retryable503Response();
    }

    return successfulGeminiResponse();
  }) as typeof fetch;

  const response = await generateAiPortfolioForecast(sampleContext);

  assert.equal(callCount, 3);
  assert.equal(response.source.mode, "ai");
  assert.equal(response.source.providerConfigured, true);
  assert.equal(response.outlook.summary, "AI sees improving usage momentum.");
});

test("Gemini fallback responses are not cached after transient provider failures", async () => {
  setGeminiEnv("no-cache-on-failure");

  let callCount = 0;

  globalThis.fetch = (async () => {
    callCount += 1;
    return retryable503Response();
  }) as typeof fetch;

  const firstResponse = await generateAiPortfolioForecast(sampleContext);
  const secondResponse = await generateAiPortfolioForecast(sampleContext);

  assert.equal(firstResponse.source.mode, "heuristic");
  assert.equal(secondResponse.source.mode, "heuristic");
  assert.equal(callCount, 6);
  assert.match(
    firstResponse.source.message,
    /Retried 3 times with backoff before falling back\./
  );
});
