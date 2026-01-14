import { Request, Response, NextFunction } from "express";

/**
 * Simple rate limiter using in-memory store
 * For production, use Redis or external service
 */
class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private windowMs: number;
  private maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  middleware = (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.connection.remoteAddress || "unknown";
    const now = Date.now();
    const windowStart = now - this.windowMs;

    // Get or create request list for this IP
    let requests = this.requests.get(key) || [];

    // Remove old requests outside the window
    requests = requests.filter((time) => time > windowStart);

    // Check if limit exceeded
    if (requests.length >= this.maxRequests) {
      return res.status(429).json({
        error: "Too many requests, please try again later",
        retryAfter: Math.ceil((requests[0] + this.windowMs - now) / 1000),
      });
    }

    // Add current request
    requests.push(now);
    this.requests.set(key, requests);

    // Set rate limit headers
    res.set({
      "X-RateLimit-Limit": this.maxRequests.toString(),
      "X-RateLimit-Remaining": (this.maxRequests - requests.length).toString(),
      "X-RateLimit-Reset": new Date(now + this.windowMs).toISOString(),
    });

    next();
  };
}

export const createRateLimiter = (windowMs?: number, maxRequests?: number) => {
  return new RateLimiter(windowMs, maxRequests).middleware;
};

/**
 * Strict rate limiter for auth endpoints (login/register)
 */
export const authRateLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5 // 5 requests
);

/**
 * General API rate limiter
 */
export const apiRateLimiter = createRateLimiter(
  60 * 1000, // 1 minute
  100 // 100 requests
);
