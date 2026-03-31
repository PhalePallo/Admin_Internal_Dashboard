// backend/src/types/user.ts

export interface User {
  email: string; // Primary key
  role: "admin" | "sales" | "ops";
  password?: string;
  is_active?: boolean;
  status?: "active" | "inactive";
  created_at?: string;
  updated_at?: string;
}

export interface CreateUserData {
  email: string;
  role?: "admin" | "sales" | "ops";
}

export interface UpdateUserData {
  email?: string;
  status?: "active" | "inactive";
  role?: "admin" | "sales" | "ops";
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  role?: "admin" | "sales" | "ops";
}

export interface InviteUserRequest {
  email: string;
  role?: "admin" | "sales" | "ops";
}

export interface AcceptInviteRequest {
  accessToken?: string;
  refreshToken?: string;
  password?: string;
}

export interface PendingUserInvitation {
  id: string;
  email: string;
  role: "admin" | "sales" | "ops";
  invited_at: string | null;
  created_at: string;
  confirmation_sent_at?: string | null;
  last_sign_in_at?: string | null;
  has_profile: boolean;
}

export interface AuthResponse {
  token: string;
  user: Omit<User, "password">;
  message: string;
}
