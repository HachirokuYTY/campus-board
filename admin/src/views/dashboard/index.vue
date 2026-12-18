<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">
          {{ greeting }}，{{ auth.admin?.name || '管理员' }}
          <span class="ml-1 text-[18px]">👋</span>
        </h1>
        <p class="mt-1 text-[12.5px] text-ink-400">{{ today }} · 今天也把校园里的委托安排明白</p>
      </div>
      <div class="flex items-center gap-1 rounded-lg bg-white p-1 shadow-card">
        <button
          v-for="opt in ranges"
          :key="opt.value"
          class="rounded-md px-3 py-1.5 text-[12.5px] transition-colors"
          :class="range === opt.value ? 'bg-brand-50 font-medium text-brand-600' : 'text-ink-600 hover:bg-[#FAFAFA]'"
          @click="changeRange(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <div
      v-if="overview?.warning?.visible"
      class="flex flex-wrap items-center gap-3 rounded-xl border border-[#FFE0A3] bg-[#FFF9E8] px-4 py-3"
    >
      <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#FFB800]/15 text-[15px]">📣</span>
      <div class="min-w-0 flex-1">
        <p class="text-[12.5px] font-medium text-[#8A6100]">考试周预警</p>
        <p class="mt-0.5 text-[12px] leading-5 text-[#9A7418]">
          {{ overview.warning.text }} {{ overview.warning.suggestion }}
        </p>
      </div>
      <el-button size="small" @click="router.push('/task/review')">去增援审核</el-button>
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div class="min-w-0 space-y-4">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <template v-if="!overview">
            <div v-for="i in 6" :key="i" class="card h-[176px] p-4">
              <div class="skeleton-bar h-3 w-20 rounded" />
              <div class="skeleton-bar mt-4 h-7 w-24 rounded" />
              <div class="skeleton-bar mt-10 h-10 w-full rounded" />
            </div>
          </template>
          <MetricCard
            v-for="card in overview?.cards || []"
            :key="card.key"
            :card="card"
            @open="router.push(card.path)"
          />
        </div>

        <ChartCard
          title="近 30 天发布 / 完成趋势"
          subtitle="发布量为橙色主线，完成量为蓝色副线"
          :option="trend"
          :height="270"
        >
          <template #actions>
            <span class="rounded-md bg-[#FAFAFA] px-2 py-1 text-[11px] text-ink-400">按天统计</span>
          </template>
        </ChartCard>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard title="任务分类占比" subtitle="按任务首个标签归类" :option="category" :height="250" :empty="!categories.length" />
          <ChartCard title="校区热度" subtitle="发布量 Top 校区" :option="campus" :height="250" :empty="!campuses.length" />
        </div>

        <ChartCard
          title="24 小时活跃热力图"
          subtitle="近 30 天任务发布的时间分布，颜色越深越活跃"
          :option="heatmap"
          :height="230"
          :empty="!heatmapData.length"
        />
      </div>

      <div class="space-y-4">
        <ActivityFeed :items="activities" :loading="activityLoading" />
        <TodoPanel :todos="overview?.todos || null" />
        <section class="card p-4">
          <h3 class="text-[14px] font-semibold text-ink-900">快捷入口</h3>
          <div class="mt-3 grid grid-cols-2 gap-2">
            <button
              v-for="entry in entries"
              :key="entry.path"
              class="flex flex-col items-start gap-2 rounded-xl border border-[#F0F1F3] px-3 py-3 text-left transition-all hover:border-brand-200 hover:bg-brand-50/50"
              @click="router.push(entry.path)"
            >
              <span class="text-[15px]">{{ entry.emoji }}</span>
              <span class="text-[12.5px] text-ink-700">{{ entry.label }}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineOptions, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import MetricCard from './MetricCard.vue';
import ActivityFeed from './ActivityFeed.vue';
import TodoPanel from './TodoPanel.vue';
import ChartCard from '@/components/ChartCard.vue';
import { useAuthStore } from '@/stores/auth';
import { useAppStore } from '@/stores/app';
import {
  getActivities,
  getCampus,
  getCategories,
  getHeatmap,
  getOverview,
  getTrends,
  type ActivityItem,
  type OverviewData,
} from '@/api/dashboard';
import { campusOption, categoryOption, heatmapOption, trendOption } from './options';
import { greetingText, todayText } from '@/utils/format';

defineOptions({ name: 'DashboardView' });

const router = useRouter();
const auth = useAuthStore();
const app = useAppStore();

const greeting = greetingText();
const today = todayText();
const range = ref('7d');
const ranges = [
  { label: '今日', value: 'today' },
  { label: '近 7 天', value: '7d' },
  { label: '近 30 天', value: '30d' },
];

const overview = ref<OverviewData | null>(null);
const trendRaw = ref<{ dates: string[]; published: number[]; completed: number[] }>({ dates: [], published: [], completed: [] });
const categories = ref<{ name: string; value: number }[]>([]);
const heatmapData = ref<number[][]>([]);
const campuses = ref<{ name: string; value: number }[]>([]);
const activities = ref<ActivityItem[]>([]);
const activityLoading = ref(true);

const trend = computed(() => trendOption(trendRaw.value));
const category = computed(() => categoryOption(categories.value));
const heatmap = computed(() => heatmapOption(heatmapData.value));
const campus = computed(() => campusOption(campuses.value));

const entries = [
  { label: '任务审核', path: '/task/review', emoji: '🛡️' },
  { label: '认证审核', path: '/verify', emoji: '🎓' },
  { label: '纠纷仲裁', path: '/task/arbitration', emoji: '⚖️' },
  { label: '用户管理', path: '/user', emoji: '👥' },
];

async function loadOverview() {
  try {
    const data = await getOverview(range.value);
    overview.value = data;
    app.setTodoBadge(data.todos.pendingTasks + data.todos.pendingVerify + data.todos.pendingDisputes);
  } catch (e) {
    console.error('看板指标加载失败', e);
  }
}

async function changeRange(value: string) {
  range.value = value;
  await loadOverview();
}

async function loadAll() {
  const results = await Promise.allSettled([
    loadOverview(),
    getTrends(30),
    getCategories(),
    getHeatmap(),
    getCampus(),
    getActivities(14),
  ]);
  if (results[1].status === 'fulfilled') trendRaw.value = results[1].value;
  if (results[2].status === 'fulfilled') categories.value = results[2].value;
  if (results[3].status === 'fulfilled') heatmapData.value = results[3].value;
  if (results[4].status === 'fulfilled') campuses.value = results[4].value;
  if (results[5].status === 'fulfilled') activities.value = results[5].value;
  activityLoading.value = false;
}

onMounted(loadAll);
</script>
