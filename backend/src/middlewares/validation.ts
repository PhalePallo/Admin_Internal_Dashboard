import { Request, Response, NextFunction } from "express";

interface ValidationError {
  field: string;
  message: string;
}

interface ValidatorRule {
  field: string;
  validate: (value: any) => boolean;
  message: string;
}

/**
 * Validate request body against rules
 */
export const validateRequest = (rules: ValidatorRule[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: ValidationError[] = [];

    for (const rule of rules) {
      const value = req.body[rule.field];

      if (!rule.validate(value)) {
        errors.push({
          field: rule.field,
          message: rule.message,
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        error: "Validation failed",
        details: errors,
      });
    }

    next();
  };
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate password strength
 */
export const isStrongPassword = (password: string): boolean => {
  return password.length >= 6;
};

/**
 * Common validation rules
 */
export const commonValidations = {
  email: {
    field: "email",
    validate: (value: any) => isValidEmail(value),
    message: "Invalid email format",
  },
  password: {
    field: "password",
    validate: (value: any) => isStrongPassword(value),
    message: "Password must be at least 6 characters",
  },
  role: {
    field: "role",
    validate: (value: any) => ["admin", "sales", "ops"].includes(value),
    message: "Role must be one of: admin, sales, ops",
  },
};
