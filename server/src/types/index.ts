import type { Request } from 'express';

export interface AuthUser {
  id: number;
  username: string;
  role: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export interface PaginationQuery {
  page?: string;
  pageSize?: string;
}

export interface ApiResponse<T = unknown> {
  code: number;
  data?: T;
  message?: string;
}
