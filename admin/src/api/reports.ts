import request from './request';

export interface ReportRow {
  id: number;
  target_type: string;
  target_id: number;
  type: string;
  type_text: string;
  status: number;
  status_text: string;
  content_snapshot: string;
  created_at: string;
  result: string;
  penalty: string;
  reporter_name?: string;
  reporter_avatar?: string;
  target_title?: string;
  target_owner?: number | null;
}

export function getReports(params: Record<string, unknown>) {
  return request.get('/reports', { params }) as Promise<{ total: number; page: number; size: number; list: ReportRow[] }>;
}

export function getReport(id: number) {
  return request.get(`/reports/${id}`) as Promise<any>;
}

export function takeReport(id: number) {
  return request.post(`/reports/${id}/take`) as Promise<{ id: number }>;
}

export function handleReport(
  id: number,
  payload: { result: string; reason: string; penalties: string[]; offlineTarget?: boolean }
) {
  return request.post(`/reports/${id}/handle`, payload) as Promise<{ id: number; actions: string[] }>;
}

export function rejectReport(id: number, reason: string) {
  return request.post(`/reports/${id}/reject`, { reason }) as Promise<{ id: number }>;
}
