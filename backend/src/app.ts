// backend/src/app.ts
import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import schoolRoutes from "./routes/schoolRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import { errorHandler, asyncHandler } from "./middlewares/errorHandler.js";
import { requestLogger, errorLogger } from "./middlewares/logger.js";
import { apiRateLimiter, authRateLimiter } from "./middlewares/rateLimiter.js";
import {
  securityHeaders,
  sanitizeRequestBody,
} from "./middlewares/security.js";

const app: Express = express();

// ============ SECURITY MIDDLEWARE ============
// Must be early in the stack
app.use(securityHeaders);
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

// ============ REQUEST PARSING MIDDLEWARE ============
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ============ LOGGING MIDDLEWARE ============
app.use(requestLogger);

// ============ INPUT SANITIZATION ============
app.use(sanitizeRequestBody);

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
// Auth routes with stricter rate limiting
app.use("/api/auth", authRateLimiter, authRoutes);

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

// ============ 404 HANDLER ============
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: "Route not found",
    path: req.url,
    method: req.method,
  });
});

// ============ ERROR HANDLING MIDDLEWARE ============
// Must be last middleware in stack
app.use(errorLogger);
app.use(errorHandler);

export default app;
