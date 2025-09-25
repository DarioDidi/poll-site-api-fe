// lib/api-client.ts
import {
  Poll,
  CreatePollData,
  Vote,
  FullVote,
  ApiResponse,
  ErrorResponseData,
  DateRange
} from '@/lib/types';
import {
  AuthResponse,
  ApiError,
  LoginCredentials,
  RegisterData,
  PasswordResetData,
  PasswordResetConfirmData,
  PasswordChangeData,
  PollsUser
} from '@/lib/types/user';

class ApiClient {
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        const errorData = data as ErrorResponseData;
        return {
          success: false,
          error: errorData.message || `HTTP error! status: ${response.status}`
        };
      }

      return {
        success: true,
        data: data as T
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'An unknown error occurred'
      };
    }
  }

  private getAuthHeader(): { Authorization: string } | {} {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      return token ? { Authorization: `Bearer ${token}` } : {};
    }
    return {};
  }

  // Poll API Methods
  async getPolls(page: number = 1, pageSize: number = 10): Promise<ApiResponse<{ polls: Poll[]; count: number; next: string | null; previous: string | null }>> {
    return this.request(`/polls/?page=${page}&page_size=${pageSize}`);
  }

  async getPollById(id: string): Promise<ApiResponse<Poll>> {
    return this.request(`/polls/${id}/`);
  }

  async createPoll(pollData: CreatePollData): Promise<ApiResponse<Poll>> {
    return this.request('/polls/', {
      method: 'POST',
      headers: {
        ...this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pollData),
    });
  }

  async updatePoll(id: string, pollData: Partial<CreatePollData>): Promise<ApiResponse<Poll>> {
    return this.request(`/polls/${id}/`, {
      method: 'PATCH',
      headers: {
        ...this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pollData),
    });
  }

  async deletePoll(id: string): Promise<ApiResponse<{ detail: string }>> {
    return this.request(`/polls/${id}/`, {
      method: 'DELETE',
      headers: this.getAuthHeader(),
    });
  }

  async voteOnPoll(pollId: string, optionIndex: number): Promise<ApiResponse<{ message: string; vote: Vote }>> {
    return this.request(`/polls/${pollId}/vote/`, {
      method: 'POST',
      headers: {
        ...this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ option_index: optionIndex }),
    });
  }

  async getPollResults(pollId: string): Promise<ApiResponse<{ results: Array<{ option: string; votes: number; percentage: number }> }>> {
    return this.request(`/polls/${pollId}/results/`);
  }

  async searchPolls(params: {
    question?: string;
    status?: 'active' | 'upcoming' | 'expired';
    created_after?: string;
    created_before?: string;
    min_votes?: number;
    max_votes?: number;
  }): Promise<ApiResponse<{ polls: Poll[]; count: number }>> {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, value.toString());
      }
    });

    return this.request(`/polls/search/?${queryParams.toString()}`);
  }

  // User Votes
  async getUserVotes(): Promise<ApiResponse<FullVote[]>> {
    return this.request('/my-votes/', {
      headers: this.getAuthHeader(),
    });
  }

  // Analytics
  async getPollAnalytics(dateRange: DateRange): Promise<ApiResponse<{
    total_polls: number;
    total_votes: number;
    active_users: number;
    votes_by_day: Array<{ date: string; count: number }>;
    popular_polls: Poll[];
  }>> {
    return this.request(`/analytics/?from=${dateRange.from}&to=${dateRange.to}`, {
      headers: this.getAuthHeader(),
    });
  }
}

export const apiClient = new ApiClient();
