import request from './request';

export interface AdminRow {
  id: number;
  account: string;
  name: string;
  role_code: string;
  role_name?: string;
  is_super?: number;
  status: number;
  last_login_at?: string;
  last_login_ip?: string;
  created_at: string;
}

export function getAdmins() {
  return request.get('/system/admins') as Promise<AdminRow[]>;
}

export function createAdmin(payload: { account: string; name: string; password: string; role_code: string }) {
  return request.post('/system/admins', payload) as Promise<{ id: number }>;
}

export function updateAdmin(id: number, payload: { name?: string; role_code?: string; status?: number }) {
  return request.put(`/system/admins/${id}`, payload) as Promise<{ id: number }>;
}

export function resetAdminPassword(id: number, password: string) {
  return request.post(`/system/admins/${id}/password`, { password }) as Promise<{ id: number }>;
}

export function deleteAdmin(id: number) {
  return request.delete(`/system/admins/${id}`) as Promise<{ id: number }>;
}

export interface RoleRow {
  code: string;
  name: string;
  perms: string[];
  is_super: number;
  adminCount: number;
}

export function getRoles() {
  return request.get('/system/roles') as Promise<RoleRow[]>;
}

export function createRole(payload: { code: string; name: string; perms: string[] }) {
  return request.post('/system/roles', payload) as Promise<{ code: string }>;
}

export function updateRole(code: string, payload: { name: string; perms: string[] }) {
  return request.put(`/system/roles/${code}`, payload) as Promise<{ code: string }>;
}

export function deleteRole(code: string, reason: string) {
  return request.delete(`/system/roles/${code}`, { data: { reason } }) as Promise<{ code: string }>;
}

export interface LogRow {
  id: number;
  admin_id: number;
  admin_name: string;
  module: string;
  action: string;
  target_type: string;
  target_id: string;
  amount: number | null;
  reason: string;
  ip: string;
  created_at: string;
}

export function getLogs(params: Record<string, unknown>) {
  return request.get('/system/logs', { params }) as Promise<{
    total: number;
    page: number;
    size: number;
    list: LogRow[];
    modules: string[];
    admins: { admin_id: number; admin_name: string }[];
  }>;
}

export function getLog(id: number) {
  return request.get(`/system/logs/${id}`) as Promise<LogRow & { before_text: string; after_text: string }>;
}

export interface ConfigItem {
  id: number;
  cfg_key: string;
  cfg_group: string;
  label: string;
  value: string;
  type: string;
  remark: string;
}

export function getConfigs() {
  return request.get('/system/configs') as Promise<{ groups: { group: string; items: ConfigItem[] }[]; total: number }>;
}

export function saveConfigs(items: { cfg_key: string; value: string }[]) {
  return request.put('/system/configs', { items }) as Promise<{ count: number }>;
}
