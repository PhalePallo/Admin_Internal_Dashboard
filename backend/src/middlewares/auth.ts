import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface DecodedToken {
  id: string;
  email: string;
  role: "admin" | "sales" | "ops";
  iat: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: DecodedToken;
    }
  }
}

/**
 * Verify JWT token and attach user info to request
 */
export const verifyToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res
        .status(401)
        .json({ error: "No token provided", requestId: req.requestId });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret"
    ) as DecodedToken;
    req.user = decoded;
    next();
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ error: "Token expired", requestId: req.requestId });
    }

    if (error.name === "JsonWebTokenError") {
      return res
        .status(401)
        .json({ error: "Invalid token", requestId: req.requestId });
    }

    res.status(401).json({ error: "Unauthorized", requestId: req.requestId });
  }
};

/**
 * Check if user has specific role(s)
 */
export const authorize = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: "User not authenticated",
        requestId: req.requestId,
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required roles: ${allowedRoles.join(", ")}`,
        requestId: req.requestId,
      });
    }

    next();
  };
};

/**
 * Require admin role
 */
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res
      .status(401)
      .json({ error: "User not authenticated", requestId: req.requestId });
  }

  if (req.user.role !== "admin") {
    return res
      .status(403)
      .json({ error: "Admin access required", requestId: req.requestId });
  }

  next();
};
