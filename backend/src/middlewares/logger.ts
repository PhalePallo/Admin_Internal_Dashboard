import { randomUUID } from "node:crypto";
import { Request, Response, NextFunction } from "express";

type LogLevel = "debug" | "info" | "warn" | "error";
type LogContext = Record<string, unknown>;

const REQUEST_ID_HEADER = "x-request-id";
const CLIENT_REQUEST_ID_HEADER = "x-client-request-id";
const MAX_REQUEST_ID_LENGTH = 128;

declare global {
  namespace Express {
    interface Request {
      startTime?: number;
      requestId?: string;
      clientRequestId?: string;
    }
  }
}

const removeUndefinedValues = (context: LogContext): LogContext =>
  Object.fromEntries(
    Object.entries(context).filter(([, value]) => value !== undefined)
  );

const writeLog = (level: LogLevel, event: string, context: LogContext = {}) => {
  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...removeUndefinedValues(context),
  });

  const stream = level === "error" ? process.stderr : process.stdout;
  stream.write(`${entry}\n`);
};

const normalizeRequestId = (value?: string | string[]) => {
  const rawValue = Array.isArray(value) ? value[0] : value;

  if (!rawValue) {
    return undefined;
  }

  const trimmed = rawValue.trim();

  if (trimmed.length === 0 || trimmed.length > MAX_REQUEST_ID_LENGTH) {
    return undefined;
  }

  return /^[A-Za-z0-9._:-]+$/.test(trimmed) ? trimmed : undefined;
};

const getClientIp = (req: Request) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor?.split(",")[0];

  return (
    forwardedIp?.trim() ||
    req.ip ||
    req.socket.remoteAddress ||
    req.connection.remoteAddress ||
    undefined
  );
};

const parseHeaderNumber = (value: string | number | string[] | undefined) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
};

const isHealthCheckRequest = (req: Request) =>
  (req.originalUrl || req.url).split("?")[0] === "/health";

export const logDebug = (event: string, context?: LogContext) =>
  writeLog("debug", event, context);

export const logInfo = (event: string, context?: LogContext) =>
  writeLog("info", event, context);

export const logWarn = (event: string, context?: LogContext) =>
  writeLog("warn", event, context);

export const logError = (event: string, context?: LogContext) =>
  writeLog("error", event, context);

export const getRequestLogContext = (req: Request): LogContext =>
  removeUndefinedValues({
    requestId: req.requestId,
    clientRequestId: req.clientRequestId,
    method: req.method,
    path: req.originalUrl || req.url,
    ip: getClientIp(req),
    userId: req.user?.id,
    userRole: req.user?.role,
  });

/**
 * Adds correlation IDs to the request as early as possible so every response
 * can be traced, including middleware rejections and validation failures.
 */
export const requestContext = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  req.requestId =
    normalizeRequestId(req.headers[REQUEST_ID_HEADER]) || randomUUID();
  req.clientRequestId = normalizeRequestId(
    req.headers[CLIENT_REQUEST_ID_HEADER]
  );

  res.setHeader("X-Request-Id", req.requestId);

  if (req.clientRequestId) {
    res.setHeader("X-Client-Request-Id", req.clientRequestId);
  }

  next();
};

/**
 * Logs one structured summary per request to keep noise down while preserving
 * correlation and timing data.
 */
export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  req.startTime = Date.now();

  if (isHealthCheckRequest(req)) {
    next();
    return;
  }

  res.on("finish", () => {
    if (res.locals.errorLogged) {
      return;
    }

    const durationMs = Date.now() - (req.startTime || Date.now());
    const log =
      res.statusCode >= 500
        ? logError
        : res.statusCode >= 400
        ? logWarn
        : logInfo;

    log("http.request.completed", {
      ...getRequestLogContext(req),
      statusCode: res.statusCode,
      durationMs,
      userAgent: req.get("user-agent") || undefined,
      responseSize: parseHeaderNumber(res.getHeader("content-length")),
    });
  });

  next();
};

/**
 * Backward-compatible passthrough kept so existing imports do not break.
 */
export const errorLogger = (
  err: Error,
  _req: Request,
  _res: Response,
  next: NextFunction
) => {
  next(err);
};
