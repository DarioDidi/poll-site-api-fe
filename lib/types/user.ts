// lib/types/user.ts
export interface PollsUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  email_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AuthUser extends PollsUser {
  // Additional auth-specific properties
  isAuthenticated: boolean;
  accessToken?: string | null;
  refreshToken?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password1: string;
  password2: string;
  first_name?: string;
  last_name?: string;
}

export interface PasswordResetData {
  email: string;
}

export interface PasswordResetConfirmData {
  token: string;
  new_password1: string;
  new_password2: string;
}

export interface PasswordChangeData {
  old_password: string;
  new_password1: string;
  new_password2: string;
}

export interface AuthResponse {
  access?: string;
  refresh?: string;
  user?: PollsUser;
  detail?: string;
}

export interface ApiError {
  code?: string;
  message: string;
  details?: Record<string, string[]>;
}
