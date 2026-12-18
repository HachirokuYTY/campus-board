import request from './request';

export interface ItemRow {
  id: number;
  title: string;
  price: number;
  original_price: number;
  category: string;
  condition_level: number;
  condition_custom?: string;
  status: number;
  status_text: string;
  views: number;
  images: string[];
  cover: string;
  created_at: string;
  offline_reason?: string;
  user_id: number;
  seller_name: string;
  seller_avatar?: string;
  seller_no?: string;
  seller_credit?: number;
}

export function getItems(params: Record<string, unknown>) {
  return request.get('/items', { params }) as Promise<{ total: number; page: number; size: number; list: ItemRow[] }>;
}

export function getItem(id: number) {
  return request.get(`/items/${id}`) as Promise<{ item: ItemRow; favoriteCount: number; reports: any[] }>;
}

export function offlineItem(id: number, reason: string) {
  return request.post(`/items/${id}/offline`, { reason }) as Promise<{ id: number }>;
}

export function batchOfflineItems(ids: number[], reason: string) {
  return request.post('/items/batch/offline', { ids, reason }) as Promise<{ count: number }>;
}

export function restoreItem(id: number) {
  return request.post(`/items/${id}/restore`) as Promise<{ id: number }>;
}

export function deleteItem(id: number, reason: string) {
  return request.delete(`/items/${id}`, { data: { reason } }) as Promise<{ id: number }>;
}
