export const authConfig = {
  baseUrl: process.env.NEXT_PUBLIC_DJANGO_API_URL || 'http://localhost:8000/api',
  endpoints: {
    login: '/auth/login/',
    logout: '/auth/logout/',
    register: '/auth/registration/',
    user: '/auth/user/',
    passwordChange: '/auth/password/change/',
    tokenRefresh: '/auth/token/refresh/',
    tokenVerify: '/auth/token/verify/',
  },
};

export type User = {
  pk: string;
  email: string;
  first_name: string;
  last_name: string;
};

export type LoginCredentials = {
  username?: string;
  email?: string;
  password: string;
};

export type RegisterCredentials = {
  email: string;
  password1: string;
  password2: string;
};
