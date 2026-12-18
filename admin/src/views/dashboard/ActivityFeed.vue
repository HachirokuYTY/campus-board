<template>
  <section class="card flex flex-col p-4">
    <header class="flex items-center justify-between">
      <h3 class="text-[14px] font-semibold text-ink-900">实时动态</h3>
      <span class="flex items-center gap-1 text-[11px] text-ink-400">
        <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-[#3ECFA0]" />
        实时
      </span>
    </header>

    <div v-if="loading" class="mt-3 space-y-4">
      <div v-for="i in 5" :key="i" class="flex items-center gap-3">
        <div class="skeleton-bar h-8 w-8 rounded-full" />
        <div class="flex-1 space-y-1.5">
          <div class="skeleton-bar h-3 w-3/4 rounded" />
          <div class="skeleton-bar h-2.5 w-1/3 rounded" />
        </div>
      </div>
    </div>

    <div v-else-if="!items.length" class="py-10 text-center text-[12px] text-ink-400">暂时还没有新动态</div>

    <ul v-else class="mt-2 max-h-[360px] space-y-0.5 overflow-y-auto pr-0.5">
      <li v-for="item in items" :key="item.type + item.target_id + item.time">
        <button
          class="flex w-full items-center gap-2.5 rounded-lg px-1 py-2 text-left transition-colors hover:bg-[#FAFAFA]"
          @click="open(item)"
        >
          <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px]" :class="meta(item.type).bg">
            {{ meta(item.type).emoji }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[12.5px] text-ink-700">
              <span class="text-ink-400">{{ item.actor }} </span>{{ item.text }}
            </span>
            <span class="mt-0.5 block truncate text-[11px] text-ink-300">{{ relativeTime(item.time) }}</span>
          </span>
          <ChevronRight :size="13" class="shrink-0 text-ink-300" />
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next';
import { useRouter } from 'vue-router';
import { relativeTime } from '@/utils/format';
import type { ActivityItem } from '@/api/dashboard';

defineProps<{ items: ActivityItem[]; loading?: boolean }>();

const router = useRouter();

const META: Record<string, { emoji: string; bg: string }> = {
  publish: { emoji: '📝', bg: 'bg-brand-50' },
  accept: { emoji: '🙋', bg: 'bg-[#EAF4FB]' },
  dispute: { emoji: '⚖️', bg: 'bg-[#F3EEFE]' },
  report: { emoji: '🚩', bg: 'bg-[#FFF7E6]' },
};

function meta(type: string) {
  return META[type] || { emoji: '🔔', bg: 'bg-[#F2F3F5]' };
}

function open(item: ActivityItem) {
  if (item.type === 'publish' || item.type === 'accept') {
    router.push({ path: '/task', query: { taskId: String(item.target_id) } });
  } else if (item.type === 'dispute') {
    router.push({ path: '/task/arbitration', query: { disputeId: String(item.target_id) } });
  } else {
    router.push('/report');
  }
}
</script>
