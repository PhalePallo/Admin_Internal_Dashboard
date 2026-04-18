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

export const PASSWORD_REQUIREMENTS_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character";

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
        requestId: req.requestId,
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
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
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
  passwordRequired: {
    field: "password",
    validate: (value: any) =>
      typeof value === "string" && value.length > 0,
    message: "Password is required",
  },
  strongPassword: {
    field: "password",
    validate: (value: any) => isStrongPassword(value),
    message: PASSWORD_REQUIREMENTS_MESSAGE,
  },
  role: {
    field: "role",
    validate: (value: any) => ["admin", "sales", "ops"].includes(value),
    message: "Role must be one of: admin, sales, ops",
  },
};
