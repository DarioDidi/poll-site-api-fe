// lib/api-auth.ts
import {
  AuthResponse,
  ApiError,
  LoginCredentials,
  RegisterData,
  PasswordResetData,
  PasswordResetConfirmData,
  PasswordChangeData,
  PollsUser,
  AuthUser
} from '@/lib/types/user';

class AuthService {
  private baseURL: string;
  private tokenRefreshPromise: Promise<string> | null = null;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<{ success: boolean; data?: T; error?: string }> {
    const url = `${this.baseURL}/auth${endpoint}`;

    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const responseData = await response.json();

      if (!response.ok) {
        // Handle different error formats from dj-rest-auth
        const errorMessage = this.getErrorMessage(responseData);
        return { success: false, error: errorMessage };
      }

      return { success: true, data: responseData as T };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error occurred'
      };
    }
  }

  private getErrorMessage(errorData: any): string {
    if (typeof errorData === 'string') {
      return errorData;
    }

    if (errorData.detail) {
      return errorData.detail;
    }

    if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
      return errorData.non_field_errors[0];
    }

    if (typeof errorData === 'object') {
      // Get first error message from object
      const firstError = Object.values(errorData)[0];
      if (Array.isArray(firstError)) {
        return firstError[0];
      }
      return String(firstError);
    }

    return 'An unknown error occurred';
  }

  private setTokens(accessToken: string, refreshToken?: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', accessToken);
      if (refreshToken) {
        localStorage.setItem('refresh_token', refreshToken);
      }
    }
  }

  private clearTokens(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
  }

  // Authentication Methods
  async login(credentials: LoginCredentials): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    const result = await this.request<AuthResponse>('/login/', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    if (result.success && result.data) {
      const { access, refresh, user } = result.data;

      if (access && user) {
        this.setTokens(access, refresh);

        const authUser: AuthUser = {
          ...user,
          isAuthenticated: true,
          accessToken: access,
          refreshToken: refresh,
        };

        return { success: true, user: authUser };
      }

      return { success: false, error: 'Invalid response from server' };
    }

    return { success: false, error: result.error };
  }

  async register(userData: RegisterData): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    const result = await this.request<AuthResponse>('/registration/', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (result.success && result.data) {
      const { access, refresh, user } = result.data;

      if (access && user) {
        this.setTokens(access, refresh);

        const authUser: AuthUser = {
          ...user,
          isAuthenticated: true,
          accessToken: access,
          refreshToken: refresh,
        };

        return { success: true, user: authUser };
      }

      return { success: false, error: 'Invalid response from server' };
    }

    return { success: false, error: result.error };
  }

  async logout(): Promise<{ success: boolean; error?: string }> {
    const result = await this.request<{ detail: string }>('/logout/', {
      method: 'POST',
      headers: this.getAuthHeader(),
    });

    this.clearTokens();

    if (result.success) {
      return { success: true };
    }

    // Even if the server request fails, clear local tokens
    return { success: true };
  }

  async getCurrentUser(): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    const result = await this.request<PollsUser>('/user/', {
      headers: this.getAuthHeader(),
    });

    if (result.success && result.data) {
      const token = this.getAccessToken();
      const authUser: AuthUser = {
        ...result.data,
        isAuthenticated: true,
        accessToken: token,
      };

      return { success: true, user: authUser };
    }

    return { success: false, error: result.error };
  }

  async updateUserProfile(userData: Partial<PollsUser>): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    const result = await this.request<PollsUser>('/user/', {
      method: 'PATCH',
      headers: {
        ...this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (result.success && result.data) {
      const token = this.getAccessToken();
      const authUser: AuthUser = {
        ...result.data,
        isAuthenticated: true,
        accessToken: token,
      };

      return { success: true, user: authUser };
    }

    return { success: false, error: result.error };
  }

  async changePassword(passwordData: PasswordChangeData): Promise<{ success: boolean; error?: string }> {
    const result = await this.request<{ detail: string }>('/password/change/', {
      method: 'POST',
      headers: {
        ...this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(passwordData),
    });

    return {
      success: result.success,
      error: result.error
    };
  }

  async requestPasswordReset(resetData: PasswordResetData): Promise<{ success: boolean; error?: string }> {
    const result = await this.request<{ detail: string }>('/password/reset/', {
      method: 'POST',
      body: JSON.stringify(resetData),
    });

    return {
      success: result.success,
      error: result.error
    };
  }

  async confirmPasswordReset(confirmData: PasswordResetConfirmData): Promise<{ success: boolean; error?: string }> {
    const result = await this.request<{ detail: string }>('/password/reset/confirm/', {
      method: 'POST',
      body: JSON.stringify(confirmData),
    });

    return {
      success: result.success,
      error: result.error
    };
  }

  async verifyEmail(token: string): Promise<{ success: boolean; error?: string }> {
    const result = await this.request<{ detail: string }>('/registration/verify-email/', {
      method: 'POST',
      body: JSON.stringify({ key: token }),
    });

    return {
      success: result.success,
      error: result.error
    };
  }

  async resendEmailVerification(email: string): Promise<{ success: boolean; error?: string }> {
    const result = await this.request<{ detail: string }>('/registration/resend-email/', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });

    return {
      success: result.success,
      error: result.error
    };
  }

  async refreshToken(): Promise<{ success: boolean; accessToken?: string; error?: string }> {
    // Prevent multiple simultaneous refresh requests
    if (this.tokenRefreshPromise) {
      const token = await this.tokenRefreshPromise;
      return { success: true, accessToken: token };
    }

    this.tokenRefreshPromise = new Promise(async (resolve, reject) => {
      try {
        const refreshToken = this.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const result = await this.request<{ access: string }>('/token/refresh/', {
          method: 'POST',
          body: JSON.stringify({ refresh: refreshToken }),
        });

        if (result.success && result.data?.access) {
          this.setTokens(result.data.access, refreshToken);
          resolve(result.data.access);
        } else {
          throw new Error(result.error || 'Failed to refresh token');
        }
      } catch (error) {
        this.clearTokens();
        reject(error);
      } finally {
        this.tokenRefreshPromise = null;
      }
    });

    try {
      const newToken = await this.tokenRefreshPromise;
      return { success: true, accessToken: newToken };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Token refresh failed' };
    }
  }

  // Utility Methods
  getAccessToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('access_token');
    }
    return null;
  }

  getRefreshToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('refresh_token');
    }
    return null;
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  private getAuthHeader(): { Authorization: string } | {} {
    const token = this.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}

export const authService = new AuthService();
