import { Request, Response, NextFunction } from "express";

interface RequestLogger extends Request {
  startTime?: number;
}

/**
 * Request logging middleware
 * Logs incoming requests and response times
 */
export const requestLogger = (
  req: RequestLogger,
  res: Response,
  next: NextFunction
) => {
  req.startTime = Date.now();

  // Log incoming request
  console.log({
    level: "info",
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get("user-agent"),
  });

  // Capture response time
  res.on("finish", () => {
    const duration = Date.now() - (req.startTime || 0);
    console.log({
      level: "info",
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
    });
  });

  next();
};

/**
 * Log only errors
 */
export const errorLogger = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error({
    level: "error",
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    error: err.message,
    stack: err.stack,
  });

  next(err);
};
