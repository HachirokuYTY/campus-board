import { defineStore } from 'pinia';
import { getMe, login as loginApi, logout as logoutApi, type AdminProfile, type LoginPayload } from '@/api/auth';
import { clearToken, getToken, setToken } from '@/api/request';
import { hasPerm } from '@/utils/perm';

const PROFILE_KEY = 'campus_admin_profile';

function readProfile(): AdminProfile | null {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
  } catch (e) {
    return null;
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => {
    const profile = readProfile();
    return {
      token: getToken(),
      admin: profile,
      perms: (profile?.perms || []) as string[],
      isSuper: Boolean(profile?.isSuper),
      loaded: false,
    };
  },
  actions: {
    async login(payload: LoginPayload, remember = true) {
      const res = await loginApi(payload);
      this.token = res.token;
      setToken(res.token, remember);
      this.admin = { ...res.admin, perms: res.perms, isSuper: res.isSuper };
      this.perms = res.perms;
      this.isSuper = res.isSuper;
      this.loaded = true;
      localStorage.setItem(PROFILE_KEY, JSON.stringify(this.admin));
      return res;
    },
    async fetchMe(force = false) {
      if (this.loaded && !force) return this.admin;
      const me = await getMe();
      this.admin = me;
      this.perms = me.perms || [];
      this.isSuper = Boolean(me.isSuper);
      this.loaded = true;
      localStorage.setItem(PROFILE_KEY, JSON.stringify(me));
      return me;
    },
    can(code?: string) {
      return hasPerm(this.perms, this.isSuper, code);
    },
    async changePassword(oldPassword: string, newPassword: string) {
      await (await import('@/api/auth')).updatePassword({ oldPassword, newPassword });
    },
    async logout() {
      try {
        await logoutApi();
      } catch (e) {
        console.error('退出登录接口异常', e);
      }
      this.reset();
    },
    reset() {
      this.token = '';
      this.admin = null;
      this.perms = [];
      this.isSuper = false;
      this.loaded = false;
      clearToken();
      localStorage.removeItem(PROFILE_KEY);
    },
  },
});
