import { defineStore } from 'pinia';
import { nextTick } from 'vue';

export interface TabItem {
  path: string;
  title: string;
  cacheName: string;
  closable: boolean;
}

const HOME: TabItem = { path: '/dashboard', title: '数据看板', cacheName: 'DashboardView', closable: false };

export const useTabsStore = defineStore('tabs', {
  state: () => ({
    list: [HOME] as TabItem[],
    cacheNames: [HOME.cacheName] as string[],
    activePath: HOME.path,
  }),
  actions: {
    addTab(tab: TabItem) {
      this.activePath = tab.path;
      const exist = this.list.find((item) => item.path === tab.path);
      if (!exist) this.list.push(tab);
      if (!this.cacheNames.includes(tab.cacheName)) this.cacheNames.push(tab.cacheName);
    },
    closeTab(path: string) {
      const index = this.list.findIndex((item) => item.path === path);
      if (index < 0) return null;
      const [removed] = this.list.splice(index, 1);
      this.cacheNames = this.cacheNames.filter((name) => name !== removed.cacheName);
      if (this.activePath === path) {
        const next = this.list[index] || this.list[index - 1] || this.list[0];
        this.activePath = next ? next.path : '/dashboard';
      }
      return this.activePath;
    },
    closeOthers(path: string) {
      this.list = this.list.filter((item) => !item.closable || item.path === path);
      this.cacheNames = this.list.map((item) => item.cacheName);
      this.activePath = path;
      return path;
    },
    closeAll() {
      this.list = [HOME];
      this.cacheNames = [HOME.cacheName];
      this.activePath = HOME.path;
      return HOME.path;
    },
    async refresh(path: string) {
      const tab = this.list.find((item) => item.path === path);
      if (!tab) return;
      this.cacheNames = this.cacheNames.filter((name) => name !== tab.cacheName);
      await nextTick();
      this.cacheNames.push(tab.cacheName);
    },
    reset() {
      this.list = [HOME];
      this.cacheNames = [HOME.cacheName];
      this.activePath = HOME.path;
    },
  },
});
