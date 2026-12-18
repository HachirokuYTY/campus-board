<template>
  <div class="flex h-9 shrink-0 items-center gap-1 border-b border-line bg-white px-3">
    <div class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
      <router-link
        v-for="tab in tabs.list"
        :key="tab.path"
        :to="tab.path"
        class="group relative flex h-9 shrink-0 items-center gap-1.5 border-r border-line px-3 text-[12.5px] transition-colors"
        :class="
          route.path === tab.path
            ? 'bg-white font-medium text-brand-500'
            : 'bg-[#F7F8FA] text-ink-600 hover:bg-white hover:text-ink-900'
        "
      >
        <span
          v-if="route.path === tab.path"
          class="absolute left-0 right-0 top-0 h-[2px] rounded-b bg-brand-500"
        />
        {{ tab.title }}
        <button
          v-if="tab.closable"
          class="grid h-4 w-4 place-items-center rounded text-ink-300 opacity-0 transition-opacity hover:bg-[#F2F3F5] hover:text-ink-600 group-hover:opacity-100"
          @click.prevent.stop="close(tab.path)"
        >
          <X :size="11" />
        </button>
      </router-link>
    </div>

    <button class="btn-icon h-7 w-7" title="刷新当前页" @click="refresh">
      <RefreshCw :size="14" />
    </button>

    <el-popover placement="bottom-end" :width="220" trigger="click">
      <template #reference>
        <button class="btn-icon h-7 w-7" title="界面设置">
          <Settings2 :size="14" />
        </button>
      </template>
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[13px] text-ink-700">显示多标签页</span>
          <el-switch :model-value="app.showTabs" size="small" @change="onToggleTabs" />
        </div>
        <div class="flex items-center justify-between text-[12px] text-ink-400">
          <span>标签页开关会记在本机</span>
        </div>
        <div class="grid grid-cols-2 gap-2 pt-1">
          <el-button size="small" @click="closeOthers">关闭其他</el-button>
          <el-button size="small" @click="closeAll">全部关闭</el-button>
        </div>
      </div>
    </el-popover>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { RefreshCw, Settings2, X } from 'lucide-vue-next';
import { useAppStore } from '@/stores/app';
import { useTabsStore } from '@/stores/tabs';

const route = useRoute();
const router = useRouter();
const tabs = useTabsStore();
const app = useAppStore();

function close(path: string) {
  const next = tabs.closeTab(path);
  if (next && route.path !== next) router.push(next);
}

function closeOthers() {
  const next = tabs.closeOthers(route.path);
  router.push(next);
}

function closeAll() {
  const next = tabs.closeAll();
  router.push(next);
}

async function refresh() {
  await tabs.refresh(route.path);
}

function onToggleTabs(value: string | number | boolean) {
  app.setShowTabs(Boolean(value));
}
</script>
