import { Request, Response, NextFunction } from "express";

/**
 * Security headers middleware
 */
export const securityHeaders = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Prevent clickjacking
  res.setHeader("X-Frame-Options", "DENY");

  // Prevent MIME type sniffing
  res.setHeader("X-Content-Type-Options", "nosniff");

  // Enable XSS protection
  res.setHeader("X-XSS-Protection", "1; mode=block");

  // Content Security Policy
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"
  );

  // Referrer Policy
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  // Remove server identification
  res.removeHeader("X-Powered-By");

  next();
};

/**
 * CSRF token generation and validation
 */
export const csrfProtection = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Skip CSRF for GET and HEAD requests
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const csrfToken = req.headers["x-csrf-token"] as string;

  if (!csrfToken) {
    return res
      .status(403)
      .json({ error: "CSRF token missing", requestId: req.requestId });
  }

  // In production, verify token against session store
  // This is a simplified example
  next();
};

/**
 * Sanitize request body to prevent injection attacks
 */
export const sanitizeInput = (obj: any): any => {
  if (typeof obj !== "object" || obj === null) {
    return obj;
  }

  const sanitized: any = Array.isArray(obj) ? [] : {};

  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const value = obj[key];

      // Remove any HTML tags and dangerous characters
      if (typeof value === "string") {
        sanitized[key] = value
          .replace(/<[^>]*>/g, "") // Remove HTML tags
          .replace(/["']/g, ""); // Remove quotes
      } else if (typeof value === "object") {
        sanitized[key] = sanitizeInput(value);
      } else {
        sanitized[key] = value;
      }
    }
  }

  return sanitized;
};

/**
 * Apply input sanitization to request body
 */
export const sanitizeRequestBody = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.body) {
    req.body = sanitizeInput(req.body);
  }
  next();
};
