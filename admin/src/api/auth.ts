import request from './request';

export interface CaptchaResult {
  captchaId: string;
  svg: string;
}

export interface LoginPayload {
  account: string;
  password: string;
  captchaId: string;
  captcha: string;
}

export interface LoginResult {
  token: string;
  admin: {
    id: number;
    account: string;
    name: string;
    roleCode: string;
    roleName: string;
  };
  perms: string[];
  isSuper: boolean;
}

export interface AdminProfile {
  id: number;
  account: string;
  name: string;
  roleCode: string;
  roleName: string;
  perms: string[];
  isSuper: boolean;
}

export const getCaptcha = () => request.get('/auth/captcha') as unknown as Promise<CaptchaResult>;
export const login = (data: LoginPayload) =>
  request.post('/auth/login', data, { silent: true } as any) as unknown as Promise<LoginResult>;
export const getMe = () => request.get('/auth/me') as unknown as Promise<AdminProfile>;
export const updatePassword = (data: { oldPassword: string; newPassword: string }) =>
  request.post('/auth/password', data) as unknown as Promise<unknown>;
export const logout = () => request.post('/auth/logout') as unknown as Promise<unknown>;
