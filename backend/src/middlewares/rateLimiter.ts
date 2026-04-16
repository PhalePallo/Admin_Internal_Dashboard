import { Request, Response, NextFunction } from "express";

type RateLimitKeyResolver = (req: Request) => string;

interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  message: string;
  keyResolver: RateLimitKeyResolver;
}

const getClientIp = (req: Request): string => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor?.split(",")[0];

  return (
    forwardedIp?.trim() ||
    req.ip ||
    req.socket.remoteAddress ||
    req.connection.remoteAddress ||
    "unknown"
  );
};

const normalizeEmail = (value: unknown): string => {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
};

const createScopedKey = (
  scope: string,
  req: Request,
  includeEmail: boolean = false
) => {
  const email = includeEmail ? normalizeEmail(req.body?.email) : "";
  const keyParts = [scope, getClientIp(req)];

  if (email) {
    keyParts.push(email);
  }

  return keyParts.join(":");
};

/**
 * Simple rate limiter using in-memory store.
 * For production, move this to Redis or another shared store.
 */
class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private windowMs: number;
  private maxRequests: number;
  private message: string;
  private keyResolver: RateLimitKeyResolver;

  constructor(options: RateLimiterOptions) {
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
    this.message = options.message;
    this.keyResolver = options.keyResolver;
  }

  middleware = (req: Request, res: Response, next: NextFunction) => {
    const key = this.keyResolver(req);
    const now = Date.now();
    const windowStart = now - this.windowMs;

    let requests = this.requests.get(key) || [];
    requests = requests.filter((time) => time > windowStart);

    if (requests.length >= this.maxRequests) {
      const retryAfter = Math.max(
        1,
        Math.ceil((requests[0] + this.windowMs - now) / 1000)
      );

      res.set({
        "Retry-After": retryAfter.toString(),
        "X-RateLimit-Limit": this.maxRequests.toString(),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": new Date(now + retryAfter * 1000).toISOString(),
      });

      return res.status(429).json({
        error: this.message,
        code: "RATE_LIMITED",
        retryAfter,
        requestId: req.requestId,
      });
    }

    requests.push(now);
    this.requests.set(key, requests);

    res.set({
      "X-RateLimit-Limit": this.maxRequests.toString(),
      "X-RateLimit-Remaining": Math.max(
        0,
        this.maxRequests - requests.length
      ).toString(),
      "X-RateLimit-Reset": new Date(now + this.windowMs).toISOString(),
    });

    next();
  };

  clear = (req: Request) => {
    this.requests.delete(this.keyResolver(req));
  };
}

export const createRateLimiter = (
  windowMs: number = 60000,
  maxRequests: number = 100,
  overrides?: Partial<Omit<RateLimiterOptions, "windowMs" | "maxRequests">>
) => {
  return new RateLimiter({
    windowMs,
    maxRequests,
    message: overrides?.message || "Too many requests, please try again later",
    keyResolver:
      overrides?.keyResolver || ((req) => createScopedKey("api", req)),
  }).middleware;
};

const loginRateLimiterInstance = new RateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  message: "Too many login attempts. Please wait before trying again.",
  keyResolver: (req) => createScopedKey("auth-login", req, true),
});

const registerRateLimiterInstance = new RateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  message: "Too many registration attempts. Please wait before trying again.",
  keyResolver: (req) => createScopedKey("auth-register", req, true),
});

const forgotPasswordRateLimiterInstance = new RateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  message:
    "Too many password reset requests. Please wait before requesting another email.",
  keyResolver: (req) => createScopedKey("auth-forgot-password", req, true),
});

const resetPasswordRateLimiterInstance = new RateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message: "Too many password reset attempts. Please wait and try again.",
  keyResolver: (req) => createScopedKey("auth-reset-password", req),
});

export const loginRateLimiter = loginRateLimiterInstance.middleware;
export const registerRateLimiter = registerRateLimiterInstance.middleware;
export const forgotPasswordRateLimiter =
  forgotPasswordRateLimiterInstance.middleware;
export const resetPasswordRateLimiter =
  resetPasswordRateLimiterInstance.middleware;
export const authRateLimiter = loginRateLimiter;
export const clearLoginRateLimit = (req: Request) => {
  loginRateLimiterInstance.clear(req);
};

/**
 * General API rate limiter
 */
export const apiRateLimiter = createRateLimiter(60 * 1000, 100, {
  message: "Too many requests, please try again later",
  keyResolver: (req) => createScopedKey("api", req),
});
