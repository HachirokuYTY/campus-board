import type { Router } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useTabsStore } from '@/stores/tabs';

export function setupGuard(router: Router): void {
  router.beforeEach(async (to) => {
    if (to.meta.public) return true;

    const auth = useAuthStore();
    if (!auth.token) {
      return { path: '/login', query: { redirect: to.fullPath } };
    }

    if (!auth.loaded) {
      try {
        await auth.fetchMe();
      } catch (e) {
        console.error('获取管理员信息失败', e);
        auth.reset();
        return { path: '/login', query: { redirect: to.fullPath } };
      }
    }

    const perm = to.meta.perm as string | undefined;
    if (perm && !auth.can(perm)) {
      return { path: '/403', query: { from: to.fullPath, perm } };
    }
    return true;
  });

  router.afterEach((to) => {
    const title = (to.meta.title as string) || '运营后台';
    document.title = `${title} · 校园委托运营后台`;

    if (to.meta.public || !to.meta.title || !to.path.startsWith('/')) return;
    const cacheName = (to.meta.cacheName as string) || '';
    if (!cacheName) return;
    const tabs = useTabsStore();
    tabs.addTab({
      path: to.path,
      title: to.meta.title as string,
      cacheName,
      closable: to.path !== '/dashboard',
    });
  });
}
