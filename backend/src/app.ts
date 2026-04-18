// backend/src/app.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { Express, Request, Response } from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import schoolRoutes from "./routes/schoolRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import aiForecastRoutes from "./routes/aiForecastRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { requestContext, requestLogger } from "./middlewares/logger.js";
import { apiRateLimiter } from "./middlewares/rateLimiter.js";
import { securityHeaders } from "./middlewares/security.js";

const app: Express = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendBuildDir = path.resolve(__dirname, "../public");
const frontendIndexPath = path.join(frontendBuildDir, "index.html");
const hasFrontendBuild = fs.existsSync(frontendIndexPath);
const defaultAllowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:1420",
  "http://127.0.0.1:1420",
  "tauri://localhost",
  "https://tauri.localhost",
];
const configuredOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([...defaultAllowedOrigins, ...configuredOrigins]);
const hasConfiguredOrigins = configuredOrigins.length > 0;

app.use(requestContext);

// ============ SECURITY MIDDLEWARE ============
// Must be early in the stack
app.use(securityHeaders);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests, curl, and desktop app contexts without an Origin header.
      if (!origin) {
        callback(null, true);
        return;
      }

      // When no frontend origins are configured, reflect the request origin so
      // local previews and same-origin deployments do not get blocked by a
      // development-only localhost list. In production, set FRONTEND_URL to
      // explicitly constrain allowed origins.
      if (!hasConfiguredOrigins) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
    optionsSuccessStatus: 200,
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-Id",
      "X-Client-Request-Id",
    ],
    exposedHeaders: ["X-Request-Id", "X-Client-Request-Id"],
  })
);

// ============ REQUEST PARSING MIDDLEWARE ============
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ============ LOGGING MIDDLEWARE ============
app.use(requestLogger);

// ============ RATE LIMITING ============
app.use(apiRateLimiter); // General API rate limiter

// ============ HEALTH CHECK ROUTE ============
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "Server is running",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ============ API ROUTES ============
app.use("/api/auth", authRoutes);

// User routes (admin only)
app.use("/api/users", userRoutes);

// Student routes (mobile and desktop database)
app.use("/api/students", studentRoutes);

// Payment routes (desktop database)
app.use("/api/payments", paymentRoutes);

// School routes (desktop database)
app.use("/api/schools", schoolRoutes);

// Support routes (desktop database)
app.use("/api/support", supportRoutes);

// Application routes (mobile database)
app.use("/api/applications", applicationRoutes);

// Dashboard route (aggregated live data)
app.use("/api/dashboard", dashboardRoutes);

// AI forecasting and decision support
app.use("/api/ai", aiForecastRoutes);

if (hasFrontendBuild) {
  app.use(express.static(frontendBuildDir));

  app.get("*", (req: Request, res: Response, next) => {
    if (
      req.path === "/health" ||
      req.path === "/api" ||
      req.path.startsWith("/api/")
    ) {
      next();
      return;
    }

    res.sendFile(frontendIndexPath);
  });
}

// ============ 404 HANDLER ============
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: "Route not found",
    path: req.url,
    method: req.method,
    requestId: req.requestId,
  });
});

// ============ ERROR HANDLING MIDDLEWARE ============
// Must be last middleware in stack
app.use(errorHandler);

export default app;
