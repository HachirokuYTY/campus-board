import axios from 'axios';
import { ElMessage } from 'element-plus';

export const TOKEN_KEY = 'campus_admin_token';

/** 记住我 → localStorage（关浏览器仍登录）；否则 sessionStorage（关浏览器失效） */
export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token: string, remember: boolean): void {
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token);
    sessionStorage.removeItem(TOKEN_KEY);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(fn: UnauthorizedHandler): void {
  unauthorizedHandler = fn;
}

const service = axios.create({
  baseURL: '/api/admin',
  timeout: 20000,
});

service.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

service.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code === 0) return body.data === undefined ? body : body.data;
      if (!(response.config as any).silent) ElMessage.error(body.message || '请求失败');
      return Promise.reject(new Error(body.message || '请求失败'));
    }
    return body;
  },
  (error) => {
    const status = error.response && error.response.status;
    const body = (error.response && error.response.data) || {};
    const silent = Boolean(error.config && (error.config as any).silent);
    if (silent) return Promise.reject(error);
    if (status === 401) {
      clearToken();
      localStorage.removeItem('campus_admin_profile');
      ElMessage.warning(body.message || '登录已过期，请重新登录');
      if (unauthorizedHandler) unauthorizedHandler();
    } else if (status === 403) {
      ElMessage.error(body.message || '无该操作权限');
    } else if (status === 404) {
      ElMessage.error(body.message || '数据不存在或已被删除');
    } else {
      ElMessage.error(body.message || '网络异常，请稍后重试');
    }
    return Promise.reject(error);
  }
);

export default service;
