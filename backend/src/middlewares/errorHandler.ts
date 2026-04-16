import { Request, Response, NextFunction } from "express";
import { getRequestLogContext, logError, logWarn } from "./logger.js";

interface ErrorWithStatus extends Error {
  status?: number;
  code?: string;
  details?: unknown;
}

/**
 * Global error handler middleware
 * Must be last middleware in the stack (with err parameter)
 */
export const errorHandler = (
  err: ErrorWithStatus,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const status = err.status || 500;
  const message = err.message || "Internal server error";
  const log = status >= 500 ? logError : logWarn;

  res.locals.errorLogged = true;

  log("http.request.failed", {
    ...getRequestLogContext(req),
    statusCode: status,
    errorName: err.name,
    errorMessage: message,
    errorCode: err.code,
    errorDetails: err.details,
    stack:
      process.env.NODE_ENV !== "production" || status >= 500
        ? err.stack
        : undefined,
  });

  // Don't expose stack trace in production
  const response: any = {
    error: message,
    status,
    requestId: req.requestId,
  };

  if (err.code) {
    response.code = err.code;
  }

  if (err.details !== undefined) {
    response.details = err.details;
  }

  if (process.env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }

  res.status(status).json(response);
};

/**
 * Async error wrapper to catch errors in async route handlers
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
