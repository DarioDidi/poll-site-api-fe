export type PollsUser = { id: string; email: string; };
type Result = {
  option: string;
  votes: number;
  percentage: number;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  is_anonymous: boolean;
  created_at: string;
  updated_at: string;
  owner_email: string;
  creator_email?: string | null;
  start_date: string;
  expiry_date: string;
  is_active: boolean;
  total_votes: number;
  has_user_voted: boolean;
  status: string;
}

export interface PollOption {
  //id: number;
  text: string;
  votes: number;
  percentage?: number
}

export interface Vote {
  id: string;
  poll_id: string;
  user_id?: string;
  option_index: number;
  created_at: string;
}

export interface FullVote {
  id: string;
  poll_id: string;
  user_id?: string;
  option_index: number;
  created_at: string;
  poll: {
    id: string;
    question: string;
    options: string[];
  };
}

export interface CreatePollData {
  question: string;
  options: string[];
  is_anonymous: boolean;
  start_date?: string;
  expiry_date: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  success: boolean;
}

export interface ErrorResponseData {
  message: string;
  code?: string;
  details?: Record<string, string[]>;
}

export interface DateRange {
  from: string;
  to: string;
}

export const defaultDateRange: DateRange = {
  from: new Date('2025-01-07').toISOString(),
  to: new Date('2030-01-01').toISOString()
};

export const ITEMS_PER_PAGE = 6;
