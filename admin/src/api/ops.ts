import request from './request';

export interface ContentRow {
  id: number;
  type: 'banner' | 'notice';
  type_text: string;
  title: string;
  cover: string;
  link: string;
  content: string;
  sort: number;
  status: number;
  status_text: string;
  start_at?: string;
  end_at?: string;
  created_at: string;
}

export function getContents(params: Record<string, unknown>) {
  return request.get('/contents', { params }) as Promise<{ total: number; page: number; size: number; list: ContentRow[] }>;
}

export function createContent(payload: Partial<ContentRow>) {
  return request.post('/contents', payload) as Promise<{ id: number }>;
}

export function updateContent(id: number, payload: Partial<ContentRow>) {
  return request.put(`/contents/${id}`, payload) as Promise<{ id: number }>;
}

export function setContentStatus(id: number, status: number) {
  return request.post(`/contents/${id}/status`, { status }) as Promise<{ id: number }>;
}

export function deleteContent(id: number, reason: string) {
  return request.delete(`/contents/${id}`, { data: { reason } }) as Promise<{ id: number }>;
}

export interface MemberLevel {
  level: number;
  name: string;
  min_growth: number;
  discount: number;
  icon: string;
  perks: string[];
  status: number;
}

export function getMemberLevels() {
  return request.get('/member/levels') as Promise<MemberLevel[]>;
}

export function updateMemberLevel(level: number, payload: Partial<MemberLevel>) {
  return request.put(`/member/levels/${level}`, payload) as Promise<{ level: number }>;
}

export function getMemberStats() {
  return request.get('/member/stats') as Promise<{
    total: number;
    recentNew: number;
    growth: { avg: number; max: number; sum: number };
    levels: (MemberLevel & { count: number; ratio: number })[];
    top: any[];
  }>;
}
