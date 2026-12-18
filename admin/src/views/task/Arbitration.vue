<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">纠纷仲裁</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">对照双方陈述与凭证，判定责任方并处理托管资金</p>
      </div>
      <div class="flex items-center gap-1 rounded-lg bg-white p-1 shadow-card">
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          class="rounded-md px-3 py-1.5 text-[12.5px] transition-colors"
          :class="status === opt.value ? 'bg-brand-50 font-medium text-brand-600' : 'text-ink-600 hover:bg-[#FAFAFA]'"
          @click="changeStatus(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <FilterBar>
      <el-input v-model="keyword" placeholder="任务标题 / 纠纷ID" clearable class="!w-[240px]">
        <template #prefix><Search :size="14" class="text-ink-300" /></template>
      </el-input>
      <span class="text-[11.5px] text-ink-300">
        待仲裁优先展示；判责后资金按责任比例结算，双方会收到站内通知
      </span>
      <template #actions>
        <el-button @click="reset">重置</el-button>
      </template>
    </FilterBar>

    <div v-if="loading" class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div v-for="i in 4" :key="i" class="card h-[168px] p-4">
        <div class="skeleton-bar h-8 w-24 rounded" />
        <div class="skeleton-bar mt-4 h-4 w-2/3 rounded" />
        <div class="skeleton-bar mt-3 h-3 w-1/2 rounded" />
      </div>
    </div>

    <div v-else-if="!list.length" class="card">
      <EmptyState title="暂无纠纷记录" description="新的纠纷申请会实时出现在这里" emoji="⚖️" />
    </div>

    <div v-else class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <article
        v-for="row in list"
        :key="row.id"
        class="card group cursor-pointer p-4 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_8px_20px_rgba(31,35,41,.08)]"
        @click="open(row.id)"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="rounded-md bg-[#F3EEFE] px-2 py-[3px] text-[11.5px] font-medium text-[#7048D6]">
              {{ row.focus || '未填写焦点' }}
            </span>
            <StatusTag type="dispute" :status="row.status" />
          </div>
          <span class="num text-[11px] text-ink-300">#{{ row.id }}</span>
        </div>

        <div class="mt-3 grid grid-cols-[1fr_36px_1fr] items-center gap-2">
          <div class="flex items-center gap-2">
            <img v-if="row.publisher_avatar" :src="assetUrl(row.publisher_avatar)" class="h-9 w-9 rounded-full object-cover" alt="" />
            <span v-else class="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-[12px] text-brand-500">
              {{ (row.publisher_name || '发').slice(0, 1) }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-[12.5px] font-medium text-ink-900">{{ row.publisher_name }}</p>
              <p class="text-[10.5px] text-ink-400">发布者 · 信用 {{ row.publisher_credit }}</p>
            </div>
          </div>
          <span class="grid h-7 place-items-center rounded-full bg-[#F3EEFE] text-[10px] font-semibold text-[#7048D6]">VS</span>
          <div class="flex flex-row-reverse items-center gap-2 text-right">
            <img v-if="row.receiver_avatar" :src="assetUrl(row.receiver_avatar)" class="h-9 w-9 rounded-full object-cover" alt="" />
            <span v-else class="grid h-9 w-9 place-items-center rounded-full bg-[#EAF4FB] text-[12px] text-[#2E7FB8]">
              {{ (row.receiver_name || '接').slice(0, 1) }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-[12.5px] font-medium text-ink-900">{{ row.receiver_name }}</p>
              <p class="text-[10.5px] text-ink-400">接单人 · 信用 {{ row.receiver_credit }}</p>
            </div>
          </div>
        </div>

        <p class="mt-3 truncate text-[12.5px] text-ink-700">{{ row.title }}</p>
        <div class="mt-2 flex items-center justify-between text-[11.5px] text-ink-400">
          <span>托管 <b class="num text-ink-900">{{ formatMoney(row.budget) }}</b></span>
          <span>{{ formatDateTime(row.created_at) }}</span>
        </div>

        <div class="mt-3 flex items-center justify-between border-t border-line pt-2.5">
          <span class="text-[11px] text-ink-300">
            {{ row.status === 2 ? `已结算 ${formatMoney(row.amount_settled)} · 已退款 ${formatMoney(row.amount_refunded)}` : '资金仍在托管中' }}
          </span>
          <span class="flex items-center gap-1 text-[12px] font-medium text-brand-500">
            {{ row.status === 2 ? '查看判责' : '去判责' }}
            <ChevronRight :size="13" class="transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </article>
    </div>

    <div v-if="list.length" class="mt-4 flex justify-end">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="size"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="sizes, prev, pager, next, total"
        background
      />
    </div>

    <ArbitrationDrawer v-model="drawerVisible" :dispute-id="activeId" @done="load" />
  </div>
</template>

<script setup lang="ts">
import { defineOptions, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ChevronRight, Search } from 'lucide-vue-next';
import FilterBar from '@/components/FilterBar.vue';
import EmptyState from '@/components/EmptyState.vue';
import StatusTag from '@/components/StatusTag.vue';
import ArbitrationDrawer from './ArbitrationDrawer.vue';
import { getDisputes, type DisputeRow } from '@/api/disputes';
import { assetUrl, formatDateTime, formatMoney } from '@/utils/format';

defineOptions({ name: 'ArbitrationView' });

const route = useRoute();
const statusOptions = [
  { label: '全部', value: '' },
  { label: '待仲裁', value: '0' },
  { label: '处理中', value: '1' },
  { label: '已判责', value: '2' },
];

const status = ref('');
const keyword = ref('');
const list = ref<DisputeRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(10);
const loading = ref(true);
const drawerVisible = ref(false);
const activeId = ref<number | null>(null);

let timer: number | undefined;
watch(keyword, () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    page.value = 1;
    load();
  }, 300);
});
watch([page, size], () => load());

async function load() {
  loading.value = true;
  try {
    const res = await getDisputes({
      status: status.value,
      keyword: keyword.value.trim(),
      page: page.value,
      size: size.value,
    });
    list.value = res.list;
    total.value = res.total;
  } catch (e) {
    console.error('加载纠纷列表失败', e);
  } finally {
    loading.value = false;
  }
}

function changeStatus(value: string) {
  status.value = value;
  page.value = 1;
  load();
}

function reset() {
  keyword.value = '';
  status.value = '';
  page.value = 1;
  load();
}

function open(id: number) {
  activeId.value = id;
  drawerVisible.value = true;
}

onMounted(async () => {
  await load();
  const disputeId = Number(route.query.disputeId);
  if (disputeId) open(disputeId);
});
</script>
