// backend/src/controllers/authController.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { supabase } from "../utils/db.js";
import {
  getUserByEmail,
  createUser,
  sanitizeUser,
} from "../models/userModel.js";
import { LoginRequest, RegisterRequest, AuthResponse } from "../types/user.js";

interface AuthError extends Error {
  status?: number;
}

/**
 * Login user with email and password
 */
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body as LoginRequest;

    // Sign in with Supabase Auth
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (authError) {
      console.error("Supabase auth error:", authError);
      const error = new Error("Invalid credentials") as AuthError;
      error.status = 401;
      throw error;
    }

    console.log("Auth successful for email:", email);
    console.log("Auth user ID:", authData.user?.id);

    // Get user details from users table using model function
    const user = await getUserByEmail(email);

    if (!user) {
      console.error("User not found in users table for email:", email);
      const error = new Error(
        "User account exists but user profile not found. Please register again to create your profile."
      ) as AuthError;
      error.status = 401;
      throw error;
    }

    console.log("User found:", { email: user.email });

    // Create JWT token
    const token = jwt.sign(
      {
        email: user.email,
        role: user.role || "sales",
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "24h" }
    );

    // Remove password from user object before sending
    const userWithoutPassword = sanitizeUser(user);

    if (!userWithoutPassword) {
      const error = new Error("Failed to sanitize user data") as AuthError;
      error.status = 500;
      throw error;
    }

    const response: AuthResponse = {
      token,
      user: userWithoutPassword,
      message: "Login successful",
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
};

/**
 * Register new user with email and password
 */
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password, role } = req.body as RegisterRequest;

    // Validate role if provided
    const validRoles = ["admin", "sales", "ops"];
    if (role && !validRoles.includes(role)) {
      const error = new Error(
        "Invalid role. Must be: admin, sales, or ops"
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    // Check if user already exists using model function
    const existingUser = await getUserByEmail(email);

    if (existingUser) {
      const error = new Error("User already exists") as AuthError;
      error.status = 400;
      throw error;
    }

    // Create user in auth.users (Supabase Auth)
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      console.error("Supabase signup error:", authError);
      const error = new Error(authError.message) as AuthError;
      error.status = 400;
      throw error;
    }

    // Create user in public.users table using model function
    // Hash the password before storing
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const userRole = role || "sales"; // Default to sales if not provided
    console.log(
      "Attempting to create user in database with email:",
      email,
      "role:",
      userRole
    );
    const user = await createUser({
      email,
      password_hash: passwordHash,
      role: userRole as "admin" | "sales" | "ops",
    });
    console.log("User created successfully:", {
      email: user.email,
      role: user.role,
    });

    // Create JWT token
    const token = jwt.sign(
      {
        email: user.email,
        role: user.role || "sales",
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "24h" }
    );

    const userWithoutPassword = sanitizeUser(user);

    if (!userWithoutPassword) {
      const error = new Error("Failed to sanitize user data") as AuthError;
      error.status = 500;
      throw error;
    }

    const response: AuthResponse = {
      token,
      user: userWithoutPassword,
      message: "Registration successful",
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};
