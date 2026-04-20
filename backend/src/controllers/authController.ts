// backend/src/controllers/authController.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import {
  supabase,
  supabaseAdmin,
  createSupabaseAuthClient,
  hasSupabaseServiceRole,
} from "../utils/db.js";
import {
  getUserByEmail,
  createUser,
  sanitizeUser,
  updateUser,
  getPendingInvitationByEmail,
} from "../models/userModel.js";
import { clearLoginRateLimit } from "../middlewares/rateLimiter.js";
import {
  isStrongPassword,
  PASSWORD_REQUIREMENTS_MESSAGE,
} from "../middlewares/validation.js";
import {
  LoginRequest,
  RegisterRequest,
  InviteUserRequest,
  AcceptInviteRequest,
  AuthResponse,
} from "../types/user.js";
import { getRedirectUrl } from "../utils/authRedirects.js";

interface AuthError extends Error {
  status?: number;
}

const VALID_ROLES = ["admin", "sales", "ops"] as const;
type UserRole = (typeof VALID_ROLES)[number];

const getPasswordUpdateErrorMessage = (message?: string) => {
  const normalizedMessage = message?.toLowerCase() || "";

  if (
    normalizedMessage.includes("different from the old password") ||
    normalizedMessage.includes("same as the old password")
  ) {
    return "Your new password must be different from your current password.";
  }

  if (message && message.trim().length > 0) {
    return message;
  }

  return "Unable to reset your password. Please try a different password or request a new reset link.";
};

const createApplicationToken = (email: string, role: UserRole) =>
  jwt.sign(
    {
      id: email,
      email,
      role,
    },
    process.env.JWT_SECRET || "your-secret-key",
    { expiresIn: "24h" }
  );

const normalizeRole = (value?: string | null): UserRole => {
  if (value && VALID_ROLES.includes(value as UserRole)) {
    return value as UserRole;
  }

  return "sales";
};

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
    const normalizedEmail = email.trim().toLowerCase();

    // Sign in with Supabase Auth
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

    if (authError) {
      console.error("Supabase auth error:", authError);
      const error = new Error("Incorrect email or password.") as AuthError;
      error.status = 401;
      throw error;
    }

    // Get user details from users table using model function
    const user = await getUserByEmail(normalizedEmail);

    if (!user) {
      console.error("User not found in users table for email:", normalizedEmail);
      const error = new Error(
        "Your account setup is not complete yet. Accept your invitation email or contact an admin for a new invite."
      ) as AuthError;
      error.status = 401;
      throw error;
    }
    clearLoginRateLimit(req);

    const token = createApplicationToken(
      user.email,
      normalizeRole(user.role)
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
 * Send a password reset email using Supabase Auth.
 * Always responds with a generic success message to avoid leaking account state.
 */
export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email } = req.body as { email?: string };

    if (!email) {
      const error = new Error("Email is required") as AuthError;
      error.status = 400;
      throw error;
    }

    const redirectUrl = getRedirectUrl(
      req,
      "/reset-password",
      "RESET_PASSWORD_REDIRECT_URL"
    );
    
    console.log("Forgot password redirect URL:", redirectUrl);
    console.log("Environment variables:", {
      RESET_PASSWORD_REDIRECT_URL: process.env.RESET_PASSWORD_REDIRECT_URL,
      SITE_URL: process.env.SITE_URL
    });

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: redirectUrl,
      }
    );

    if (resetError) {
      console.error("Supabase forgot password error:", resetError);
    }

    res.json({
      message:
        "If that email is registered, password reset instructions have been sent.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Complete a password reset using the recovery tokens from the reset link.
 */
export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { accessToken, refreshToken, password } = req.body as {
      accessToken?: string;
      refreshToken?: string;
      password?: string;
    };

    if (!accessToken || !refreshToken) {
      const error = new Error(
        "This password reset link is invalid or incomplete."
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    if (!password || !isStrongPassword(password)) {
      const error = new Error(PASSWORD_REQUIREMENTS_MESSAGE) as AuthError;
      error.status = 400;
      throw error;
    }

    const recoveryClient = createSupabaseAuthClient();

    const { error: sessionError } = await recoveryClient.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    if (sessionError) {
      console.error("Supabase reset session error:", sessionError);
      const error = new Error(
        "This password reset link is invalid or has expired. Request a new one."
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    const { error: updateError } = await recoveryClient.auth.updateUser({
      password,
    });

    if (updateError) {
      console.error("Supabase password update error:", updateError);
      const error = new Error(
        getPasswordUpdateErrorMessage(updateError.message)
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    await recoveryClient.auth.signOut();

    res.json({
      message: "Password updated successfully. Please sign in with your new password.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Deprecated legacy direct-registration flow.
 * Use inviteUser for new internal users so they can create their own password.
 */
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password, role } = req.body as RegisterRequest;
    const normalizedEmail = email.trim().toLowerCase();

    if (role && !VALID_ROLES.includes(role)) {
      const error = new Error(
        "Invalid role. Must be: admin, sales, or ops"
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    // Check if user already exists using model function
    const existingUser = await getUserByEmail(normalizedEmail);

    if (existingUser) {
      const error = new Error("User already exists") as AuthError;
      error.status = 400;
      throw error;
    }

    // Create user in auth.users (Supabase Auth)
    const { error: authError } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
    });

    if (authError) {
      console.error("Supabase signup error:", authError);
      const error = new Error(authError.message) as AuthError;
      error.status = 400;
      throw error;
    }

    const userRole = normalizeRole(role);
    const user = await createUser({
      email: normalizedEmail,
      role: userRole,
    });

    const token = createApplicationToken(
      user.email,
      normalizeRole(user.role)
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

/**
 * Invite a new user to set up their own password.
 */
export const inviteUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, role } = req.body as InviteUserRequest;
    const normalizedEmail = email.trim().toLowerCase();
    const userRole = normalizeRole(role);

    if (!hasSupabaseServiceRole) {
      const error = new Error(
        "User invitations require SUPABASE_SERVICE_ROLE_KEY to be configured."
      ) as AuthError;
      error.status = 500;
      throw error;
    }

    const existingUser = await getUserByEmail(normalizedEmail);

    if (existingUser) {
      const error = new Error("User already exists") as AuthError;
      error.status = 400;
      throw error;
    }

    const existingInvitation = await getPendingInvitationByEmail(normalizedEmail);

    if (existingInvitation) {
      const error = new Error(
        "An invitation is already pending for this email. Ask the user to check their inbox, or cancel the pending invite before sending another."
      ) as AuthError;
      error.status = 409;
      throw error;
    }

    const inviteRedirectUrl = getRedirectUrl(
      req,
      "/accept-invite",
      "INVITE_REDIRECT_URL"
    );
    
    console.log("Invite user redirect URL:", inviteRedirectUrl);
    console.log("Environment variables:", {
      INVITE_REDIRECT_URL: process.env.INVITE_REDIRECT_URL,
      SITE_URL: process.env.SITE_URL
    });
    console.log("Inviting user:", normalizedEmail, "with role:", userRole);

    const { data, error: inviteError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(normalizedEmail, {
        data: { role: userRole },
        redirectTo: inviteRedirectUrl,
      });

    console.log("Invite response:", { data, error: inviteError });

    if (inviteError) {
      console.error("Supabase invite error:", inviteError);
      const normalizedMessage = inviteError.message?.toLowerCase() || "";

      if (
        inviteError.status === 429 ||
        inviteError.code === "over_email_send_rate_limit" ||
        normalizedMessage.includes("rate limit")
      ) {
        const error = new Error(
          "Email sending is temporarily rate limited by Supabase. Please wait a few minutes before sending another invite."
        ) as AuthError;
        error.status = 429;
        throw error;
      }

      const message =
        normalizedMessage.includes("already") ||
        normalizedMessage.includes("exists")
          ? "User already exists or has a pending invitation."
          : inviteError.message;
      const error = new Error(message) as AuthError;
      error.status = 400;
      throw error;
    }

    res.status(201).json({
      message: "Invitation sent successfully.",
      invitedUser: {
        email: normalizedEmail,
        role: userRole,
        invited_at: data.user?.invited_at ?? new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Complete an invite by setting the user's password and creating the app profile.
 */
export const acceptInvite = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { accessToken, refreshToken, password } =
      req.body as AcceptInviteRequest;

    console.log("Accept invite request body:", {
      accessToken: accessToken ? "present" : "missing",
      refreshToken: refreshToken ? "present" : "missing",
      password: password ? "present" : "missing",
      fullBody: req.body
    });

    if (!accessToken || !refreshToken) {
      const error = new Error(
        "This invitation link is invalid or incomplete."
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    if (!password || !isStrongPassword(password)) {
      const error = new Error(PASSWORD_REQUIREMENTS_MESSAGE) as AuthError;
      error.status = 400;
      throw error;
    }

    const inviteClient = createSupabaseAuthClient();
    const { error: sessionError } = await inviteClient.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    if (sessionError) {
      console.error("Supabase invite session error:", sessionError);
      const error = new Error(
        "This invitation link is invalid or has expired. Ask an admin to send a new one."
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    const { data: authUserData, error: authUserError } =
      await inviteClient.auth.getUser();

    if (authUserError || !authUserData.user?.email) {
      console.error("Supabase invite user lookup error:", authUserError);
      const error = new Error(
        "We could not verify the invited account. Ask an admin to resend the invitation."
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    const normalizedEmail = authUserData.user.email.trim().toLowerCase();
    const invitedRole = normalizeRole(
      (authUserData.user.user_metadata?.role as string | undefined) ||
        (authUserData.user.app_metadata?.role as string | undefined)
    );

    const { error: updatePasswordError } = await inviteClient.auth.updateUser({
      password,
    });

    if (updatePasswordError) {
      console.error("Supabase invite password update error:", updatePasswordError);
      const error = new Error(
        getPasswordUpdateErrorMessage(updatePasswordError.message)
      ) as AuthError;
      error.status = 400;
      throw error;
    }

    const existingUser = await getUserByEmail(normalizedEmail);
    const user = existingUser
      ? await updateUser(normalizedEmail, {
          role: normalizeRole(existingUser.role || invitedRole),
          status: "active",
        })
      : await createUser({
          email: normalizedEmail,
          role: invitedRole,
        });

    const userWithoutPassword = sanitizeUser(user);

    if (!userWithoutPassword) {
      const error = new Error("Failed to prepare the invited user profile.") as AuthError;
      error.status = 500;
      throw error;
    }

    const token = createApplicationToken(
      userWithoutPassword.email,
      normalizeRole(userWithoutPassword.role)
    );

    res.json({
      token,
      user: userWithoutPassword,
      message: "Account setup complete.",
    } satisfies AuthResponse);
  } catch (error) {
    next(error);
  }
};
