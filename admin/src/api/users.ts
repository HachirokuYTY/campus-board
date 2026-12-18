import request from './request';

export interface UserRow {
  id: number;
  nickname: string;
  avatar: string;
  real_name: string;
  student_no: string;
  school: string;
  department: string;
  campus: string;
  phone: string;
  verified: number;
  balance: string | number;
  rating: string | number;
  growth: number;
  member_level: number;
  credit_score: number;
  ban_until: string | null;
  role: number;
  created_at: string;
  status?: string;
}

export interface UserListResult {
  total: number;
  page: number;
  size: number;
  list: UserRow[];
}

export const getUsers = (params: Record<string, unknown>) =>
  request.get('/users', { params }) as unknown as Promise<UserListResult>;

export const getUser = (id: number) => request.get(`/users/${id}`) as unknown as Promise<any>;

export const getUserTab = (id: number, tab: string) =>
  request.get(`/users/${id}/tabs`, { params: { tab } }) as unknown as Promise<any[]>;

export const warnUser = (id: number, reason: string) =>
  request.post(`/users/${id}/warn`, { reason }) as unknown as Promise<unknown>;

export const banUser = (id: number, days: number, reason: string) =>
  request.post(`/users/${id}/ban`, { days, reason }) as unknown as Promise<unknown>;

export const unbanUser = (id: number, reason: string) =>
  request.post(`/users/${id}/unban`, { reason }) as unknown as Promise<unknown>;

export const adjustCredit = (id: number, delta: number, reason: string) =>
  request.post(`/users/${id}/credit`, { delta, reason }) as unknown as Promise<unknown>;
