import request from './request';

export interface VerifyItem {
  id: number;
  user_id: number;
  real_name: string;
  student_no: string;
  school: string;
  campus: string;
  department: string;
  card_images: string;
  images: string[];
  submitted_at: string;
  wait_minutes: number;
  nickname: string;
  avatar: string;
  verified: number;
  overdue: boolean;
}

export interface VerifyDetail extends VerifyItem {
  compare: { label: string; apply: string; current: string; same: boolean }[];
  status: number;
  reason: string;
}

export const getVerifyQueue = () =>
  request.get('/verify/queue') as unknown as Promise<{ total: number; list: VerifyItem[] }>;

export const getVerifyDetail = (id: number) =>
  request.get(`/verify/${id}`) as unknown as Promise<VerifyDetail>;

export const approveVerify = (id: number) =>
  request.post(`/verify/${id}/approve`) as unknown as Promise<unknown>;

export const rejectVerify = (id: number, reason: string) =>
  request.post(`/verify/${id}/reject`, { reason }) as unknown as Promise<unknown>;
