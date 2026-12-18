<template>
  <section class="card p-4">
    <header class="flex items-center justify-between">
      <h3 class="text-[14px] font-semibold text-ink-900">待办清单</h3>
      <span class="text-[11px] text-ink-400">点击直达工作台</span>
    </header>

    <div class="mt-3 space-y-1">
      <button
        v-for="item in list"
        :key="item.key"
        class="flex w-full items-center gap-2.5 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-[#FAFAFA]"
        @click="router.push(item.path)"
      >
        <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg" :class="item.bg">
          <component :is="item.icon" :size="15" :class="item.color" />
        </span>
        <span class="flex-1">
          <span class="block text-[12.5px] text-ink-700">{{ item.label }}</span>
          <span class="mt-0.5 block text-[11px] text-ink-300">{{ item.hint }}</span>
        </span>
        <span
          class="min-w-[22px] rounded-full px-1.5 py-0.5 text-center text-[11.5px] font-medium num"
          :class="item.count > 0 ? 'bg-brand-500 text-white' : 'bg-[#F2F3F5] text-ink-400'"
        >
          {{ item.count }}
        </span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { BadgeCheck, ClipboardCheck, Flag, Scale } from 'lucide-vue-next';
import type { OverviewData } from '@/api/dashboard';

const props = defineProps<{ todos?: OverviewData['todos'] | null }>();
const router = useRouter();

const list = computed(() => {
  const t = props.todos;
  return [
    {
      key: 'task',
      label: '待审核任务',
      hint: '超 60 分钟未处理将标红',
      count: t?.pendingTasks ?? 0,
      path: '/task/review',
      icon: ClipboardCheck,
      bg: 'bg-brand-50',
      color: 'text-brand-500',
    },
    {
      key: 'verify',
      label: '待审核认证',
      hint: '学生证 / 校园卡人工核验',
      count: t?.pendingVerify ?? 0,
      path: '/verify',
      icon: BadgeCheck,
      bg: 'bg-[#EAF7F2]',
      color: 'text-[#3ECFA0]',
    },
    {
      key: 'dispute',
      label: '待仲裁纠纷',
      hint: '积分冻结中，等待判责',
      count: t?.pendingDisputes ?? 0,
      path: '/task/arbitration',
      icon: Scale,
      bg: 'bg-[#F3EEFE]',
      color: 'text-[#8B5CF6]',
    },
    {
      key: 'report',
      label: '待处理举报',
      hint: '第二批开放工单处理',
      count: t?.pendingReports ?? 0,
      path: '/report',
      icon: Flag,
      bg: 'bg-[#FFF7E6]',
      color: 'text-[#FFB800]',
    },
  ];
});
</script>
