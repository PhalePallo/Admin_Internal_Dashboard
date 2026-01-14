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
  password_hash?: string;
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

export interface AuthResponse {
  token: string;
  user: Omit<User, "password">;
  message: string;
}
