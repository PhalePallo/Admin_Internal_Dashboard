import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import jwt from "jsonwebtoken";
import app from "../src/app.ts";

let server: Server;
let baseUrl: string;

const jsonHeaders = {
  "Content-Type": "application/json",
};

const createToken = (role: "admin" | "sales" | "ops" = "sales") =>
  jwt.sign(
    {
      id: `${role}@example.com`,
      email: `${role}@example.com`,
      role,
    },
    process.env.JWT_SECRET || "your-secret-key",
    { expiresIn: "1h" }
  );

const request = (path: string, init?: RequestInit) =>
  fetch(`${baseUrl}${path}`, init);

const restoreEnvValue = (key: string, value: string | undefined) => {
  if (value === undefined) {
    delete process.env[key];
    return;
  }

  process.env[key] = value;
};

const previousAiEnv = {
  provider: process.env.AI_PROVIDER,
  key: process.env.AI_API_KEY,
  model: process.env.AI_MODEL,
  baseUrl: process.env.AI_API_BASE_URL,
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

test.before(async () => {
  delete process.env.AI_PROVIDER;
  delete process.env.AI_API_KEY;
  delete process.env.AI_MODEL;
  delete process.env.AI_API_BASE_URL;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;
  delete process.env.GEMINI_API_BASE_URL;

  server = await new Promise<Server>((resolve, reject) => {
    const instance = app.listen(0);
    instance.once("listening", () => resolve(instance));
    instance.once("error", reject);
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Unable to resolve the test server address.");
  }

  baseUrl = `http://127.0.0.1:${(address as AddressInfo).port}`;
});

test.after(async () => {
  restoreEnvValue("AI_PROVIDER", previousAiEnv.provider);
  restoreEnvValue("AI_API_KEY", previousAiEnv.key);
  restoreEnvValue("AI_MODEL", previousAiEnv.model);
  restoreEnvValue("AI_API_BASE_URL", previousAiEnv.baseUrl);
  restoreEnvValue("GEMINI_API_KEY", previousAiEnv.geminiKey);
  restoreEnvValue("GEMINI_MODEL", previousAiEnv.geminiModel);
  restoreEnvValue("GEMINI_API_BASE_URL", previousAiEnv.geminiBaseUrl);

  if (!server) {
    return;
  }

  server.closeAllConnections?.();

  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
});

test("AI portfolio forecast requires authentication", async () => {
  const response = await request("/api/ai/portfolio-forecast", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ context: sampleContext }),
  });
  const payload = await response.json();

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});

test("AI portfolio forecast validates the request body", async () => {
  const response = await request("/api/ai/portfolio-forecast", {
    method: "POST",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${createToken("ops")}`,
    },
    body: JSON.stringify({ context: { invalid: true } }),
  });
  const payload = await response.json();

  assert.equal(response.status, 400);
  assert.equal(payload.error, "A valid AI forecast context is required.");
  assert.equal(typeof payload.requestId, "string");
});

test("AI portfolio forecast returns heuristic insights when no provider is configured", async () => {
  const response = await request("/api/ai/portfolio-forecast", {
    method: "POST",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${createToken("admin")}`,
    },
    body: JSON.stringify({ context: sampleContext }),
  });
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.message, "AI portfolio forecast generated successfully");
  assert.equal(payload.data.source.mode, "heuristic");
  assert.equal(payload.data.source.providerConfigured, false);
  assert.equal(payload.data.forecasts.length, 3);
  assert.equal(payload.data.decisions.length, 3);
  assert.equal(payload.data.outlook.forecastWindow, "Next 30 days");
});
