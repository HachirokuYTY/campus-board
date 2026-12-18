import { defineStore } from 'pinia';

const COLLAPSE_KEY = 'campus_admin_sidebar';
const TABS_KEY = 'campus_admin_show_tabs';

export const useAppStore = defineStore('app', {
  state: () => ({
    collapsed: localStorage.getItem(COLLAPSE_KEY) === '1',
    showTabs: localStorage.getItem(TABS_KEY) !== '0',
    todoBadge: 0,
  }),
  actions: {
    toggleSidebar() {
      this.collapsed = !this.collapsed;
      localStorage.setItem(COLLAPSE_KEY, this.collapsed ? '1' : '0');
    },
    setShowTabs(value: boolean) {
      this.showTabs = value;
      localStorage.setItem(TABS_KEY, value ? '1' : '0');
    },
    setTodoBadge(count: number) {
      this.todoBadge = Math.max(0, Number(count) || 0);
    },
  },
});
