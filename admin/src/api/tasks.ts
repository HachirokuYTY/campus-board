import request from './request';

export interface TaskRow {
  id: number;
  title: string;
  description: string;
  budget: string | number;
  tags: string;
  status: number;
  review_status: number;
  is_urgent: number;
  created_at: string;
  finished_at: string | null;
  publisher_id: number;
  receiver_id: number | null;
  publisher_name: string;
  publisher_avatar: string;
  receiver_name: string | null;
  receiver_avatar: string | null;
  dispute_flag: number;
}

export interface TaskDetail {
  task: any;
  order: any;
  chat: { id: number; from_user: number; to_user: number; content: string; created_at: string }[];
  disputes: { id: number; status: number; focus: string; created_at: string }[];
  publisherViolations: number;
  sensitiveHits: string[];
}

export const getTasks = (params: Record<string, unknown>) =>
  request.get('/tasks', { params }) as unknown as Promise<{
    total: number;
    page: number;
    size: number;
    list: TaskRow[];
  }>;

export const getTask = (id: number) => request.get(`/tasks/${id}`) as unknown as Promise<TaskDetail>;

export const getReviewQueue = () =>
  request.get('/tasks/review/queue') as unknown as Promise<{ total: number; list: any[] }>;

export const approveTask = (id: number) =>
  request.post(`/tasks/${id}/approve`) as unknown as Promise<unknown>;

export const rejectTask = (id: number, reason: string) =>
  request.post(`/tasks/${id}/reject`, { reason }) as unknown as Promise<unknown>;

export const offlineTask = (id: number, reason: string) =>
  request.post(`/tasks/${id}/offline`, { reason }) as unknown as Promise<unknown>;

export const batchOffline = (ids: number[], reason: string) =>
  request.post('/tasks/batch/offline', { ids, reason }) as unknown as Promise<unknown>;

export const forceFinishTask = (id: number, reason: string) =>
  request.post(`/tasks/${id}/force-finish`, { reason }) as unknown as Promise<unknown>;

export const manualReviewTask = (id: number, reason?: string) =>
  request.post(`/tasks/${id}/manual-review`, { reason }) as unknown as Promise<unknown>;
