<template>
  <aside
    class="flex h-screen shrink-0 flex-col border-r border-line bg-white transition-[width] duration-200"
    :class="app.collapsed ? 'w-16' : 'w-[220px]'"
  >
    <div class="flex h-16 items-center gap-2.5 px-4">
      <div class="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-brand-400 to-brand-600 text-lg shadow-[0_4px_12px_rgba(255,122,69,.32)]">
        🧾
      </div>
      <div v-if="!app.collapsed" class="min-w-0 leading-tight">
        <p class="truncate text-[15px] font-semibold text-ink-900">校园委托</p>
        <p class="truncate text-[11px] text-ink-400">运营管理后台</p>
      </div>
    </div>

    <nav class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2.5 pb-3">
      <div v-for="group in visibleGroups" :key="group.title" class="mt-2 first:mt-1">
        <p
          v-if="!app.collapsed"
          class="px-2 pb-1.5 pt-2 text-[12px] font-medium tracking-wide text-ink-400"
        >
          {{ group.title }}
        </p>
        <div v-else class="mx-2 my-2 h-px bg-line" />

        <router-link
          v-for="item in group.items"
          :key="item.path"
          :to="item.path"
          :title="item.title"
          class="group relative mb-0.5 flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] transition-colors"
          :class="
            isActive(item.path)
              ? 'bg-brand-50 font-medium text-brand-500'
              : 'text-ink-600 hover:bg-[#FAFAFA] hover:text-ink-900'
          "
        >
          <span
            v-if="isActive(item.path)"
            class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-brand-500"
          />
          <component
            :is="icons[item.icon]"
            :size="18"
            :stroke-width="isActive(item.path) ? 2.2 : 1.8"
            class="shrink-0"
            :class="isActive(item.path) ? 'text-brand-500' : 'text-ink-400 group-hover:text-ink-600'"
          />
          <span v-if="!app.collapsed" class="min-w-0 flex-1 truncate">{{ item.title }}</span>
          <span
            v-if="!app.collapsed && item.building"
            class="shrink-0 rounded bg-[#F2F3F5] px-1 py-0.5 text-[10px] leading-none text-ink-400"
          >
            建设
          </span>
        </router-link>
      </div>
    </nav>

    <button
      class="mx-2.5 mb-3 flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line text-[12px] text-ink-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-500"
      @click="app.toggleSidebar()"
    >
      <PanelLeftClose v-if="!app.collapsed" :size="15" />
      <PanelLeftOpen v-else :size="15" />
      <span v-if="!app.collapsed">收起侧边栏</span>
    </button>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import {
  BadgeCheck,
  ClipboardList,
  Crown,
  Flag,
  KeyRound,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  ScrollText,
  Settings2,
  ShieldCheck,
  Sparkles,
  Store,
  UserCog,
  Users,
  Wallet,
} from 'lucide-vue-next';
import { MENU_GROUPS } from '@/router/routes';
import { useAppStore } from '@/stores/app';
import { useAuthStore } from '@/stores/auth';

const app = useAppStore();
const auth = useAuthStore();
const route = useRoute();

const icons: Record<string, any> = {
  LayoutDashboard,
  ClipboardList,
  ShieldCheck,
  Scale,
  Store,
  Users,
  BadgeCheck,
  Flag,
  Wallet,
  Sparkles,
  Crown,
  UserCog,
  KeyRound,
  ScrollText,
  Settings2,
};

const visibleGroups = computed(() =>
  MENU_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => auth.can(item.perm)),
  })).filter((group) => group.items.length > 0)
);

function isActive(path: string): boolean {
  return route.path === path;
}
</script>
