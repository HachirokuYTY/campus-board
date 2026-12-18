<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">举报工单</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">受理用户举报，核实后联动下架、扣分与封禁，并向双方反馈结果</p>
      </div>
      <div class="flex items-center gap-2 text-[12px] text-ink-400">
        <span class="rounded-full bg-brand-50 px-2 py-1 text-brand-600">待受理优先</span>
        <span>共 <b class="num text-ink-600">{{ total }}</b> 条工单</span>
      </div>
    </div>

    <FilterBar>
      <el-input v-model="filters.keyword" placeholder="快照内容 / 工单ID" clearable class="!w-[240px]">
        <template #prefix><Search :size="14" class="text-ink-300" /></template>
      </el-input>
      <el-select v-model="filters.type" placeholder="举报类型" clearable class="!w-[130px]">
        <el-option label="违规内容" value="content" />
        <el-option label="欺诈交易" value="fraud" />
        <el-option label="骚扰辱骂" value="harass" />
        <el-option label="安全隐患" value="safety" />
      </el-select>
      <el-select v-model="filters.status" placeholder="工单状态" clearable class="!w-[130px]">
        <el-option label="待受理" :value="0" />
        <el-option label="处理中" :value="1" />
        <el-option label="已办结" :value="2" />
        <el-option label="已驳回" :value="3" />
      </el-select>
      <div class="flex items-center gap-2">
        <el-button @click="reset">重置</el-button>
      </div>
      <template #more>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="举报开始"
          end-placeholder="举报结束"
          value-format="YYYY-MM-DD"
          class="!w-[250px]"
        />
        <span class="text-[11.5px] text-ink-300">办结后系统会同时通知举报人与被举报人</span>
      </template>
    </FilterBar>

    <div class="card overflow-hidden">
      <TableSkeleton v-if="loading" :rows="8" />
      <template v-else>
        <el-table :data="list" style="width: 100%" :row-style="{ height: '64px' }">
          <el-table-column label="工单" width="130">
            <template #default="{ row }">
              <p class="num text-[12.5px] font-medium text-ink-900">#{{ row.id }}</p>
              <span
                class="mt-1 inline-block rounded px-1.5 py-0.5 text-[10.5px]"
                :class="TYPE_STYLE[row.type] || 'bg-[#F2F3F5] text-ink-600'"
              >
                {{ row.type_text }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="被举报对象" min-width="200">
            <template #default="{ row }">
              <p class="truncate text-[12.5px] text-ink-900">{{ row.target_title }}</p>
              <p class="mt-0.5 text-[11px] text-ink-400">
                {{ targetTypeText(row.target_type) }} #{{ row.target_id }}
              </p>
            </template>
          </el-table-column>
          <el-table-column label="举报人" width="140">
            <template #default="{ row }">
              <UserCell :name="row.reporter_name" :avatar="row.reporter_avatar" sub="举报人" />
            </template>
          </el-table-column>
          <el-table-column label="举报内容" min-width="240">
            <template #default="{ row }">
              <p class="line-clamp-2 text-[12px] leading-5 text-ink-600">{{ row.content_snapshot }}</p>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }"><StatusTag type="report" :status="row.status" /></template>
          </el-table-column>
          <el-table-column label="举报时间" width="130">
            <template #default="{ row }">
              <span class="num text-[12px] text-ink-400">{{ formatDateTime(row.created_at) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openDrawer(row.id)">
                {{ row.status < 2 ? '处理' : '详情' }}
              </el-button>
              <el-button
                v-if="row.status === 0"
                v-perm="'report:handle'"
                link
                size="small"
                @click="take(row.id)"
              >
                受理
              </el-button>
              <el-button
                v-if="row.status < 2"
                v-perm="'report:handle'"
                link
                size="small"
                class="!text-[#F5483B]"
                @click="openReject(row.id)"
              >
                驳回
              </el-button>
            </template>
          </el-table-column>
          <template #empty>
            <EmptyState title="没有符合条件的工单" description="待受理工单会优先展示" emoji="🚩" />
          </template>
        </el-table>

        <div class="flex items-center justify-between border-t border-line px-4 py-3">
          <span class="text-[12px] text-ink-400">同一目标被多次举报时，可在详情中查看历史记录</span>
          <el-pagination
            v-model:current-page="page"
            v-model:page-size="size"
            :total="total"
            :page-sizes="[10, 20, 50]"
            layout="sizes, prev, pager, next, total"
            background
          />
        </div>
      </template>
    </div>

    <ReportDrawer v-model="drawerVisible" :report-id="activeId" @changed="load" />

    <ConfirmModal
      v-model="rejectVisible"
      title="驳回举报"
      description="驳回后工单结束，举报人会收到说明；如属误报可选择此操作。"
      :templates="['证据不足，无法核实', '内容未违反平台规则', '重复举报，已合并处理', '双方已自行协商解决']"
      reason-label="驳回原因"
      confirm-text="确认驳回"
      :notify="{ title: '举报未予受理', content: '你提交的举报经核实未达到处理标准，原因：{原因}' }"
      :loading="submitting"
      @confirm="submitReject"
    />
  </div>
</template>

<script setup lang="ts">
import { defineOptions, onMounted, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from 'lucide-vue-next';
import FilterBar from '@/components/FilterBar.vue';
import TableSkeleton from '@/components/TableSkeleton.vue';
import EmptyState from '@/components/EmptyState.vue';
import StatusTag from '@/components/StatusTag.vue';
import UserCell from '@/components/UserCell.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import ReportDrawer from './ReportDrawer.vue';
import { getReports, rejectReport, takeReport, type ReportRow } from '@/api/reports';
import { formatDateTime } from '@/utils/format';

defineOptions({ name: 'ReportListView' });

const TYPE_STYLE: Record<string, string> = {
  content: 'bg-[#FFF1EA] text-[#C2410C]',
  fraud: 'bg-[#FDECEA] text-[#C93A2E]',
  harass: 'bg-[#F3EEFE] text-[#7048D6]',
  safety: 'bg-[#FFF7E6] text-[#B77E00]',
};

const filters = reactive({ keyword: '', type: '', status: '' as number | string });
const dateRange = ref<[string, string] | null>(null);
const list = ref<ReportRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);
const loading = ref(true);
const drawerVisible = ref(false);
const activeId = ref<number | null>(null);
const rejectVisible = ref(false);
const rejectId = ref<number | null>(null);
const submitting = ref(false);

let timer: number | undefined;
watch(
  [() => filters.keyword, () => filters.type, () => filters.status, dateRange],
  () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      page.value = 1;
      load();
    }, 300);
  }
);
watch([page, size], () => load());

function targetTypeText(type: string) {
  return { task: '任务', item: '商品', user: '用户', comment: '评论' }[type] || type;
}

async function load() {
  loading.value = true;
  try {
    const res = await getReports({
      ...filters,
      keyword: filters.keyword.trim(),
      startDate: dateRange.value?.[0] || '',
      endDate: dateRange.value?.[1] || '',
      page: page.value,
      size: size.value,
    });
    list.value = res.list;
    total.value = res.total;
  } catch (e) {
    console.error('加载举报工单失败', e);
  } finally {
    loading.value = false;
  }
}

function reset() {
  filters.keyword = '';
  filters.type = '';
  filters.status = '';
  dateRange.value = null;
  page.value = 1;
  load();
}

function openDrawer(id: number) {
  activeId.value = id;
  drawerVisible.value = true;
}

async function take(id: number) {
  try {
    await takeReport(id);
    ElMessage.success('已受理，可继续核实处理');
    load();
  } catch (e) {
    console.error('受理失败', e);
  }
}

function openReject(id: number) {
  rejectId.value = id;
  rejectVisible.value = true;
}

async function submitReject({ reason }: { reason: string }) {
  if (!rejectId.value) return;
  submitting.value = true;
  try {
    await rejectReport(rejectId.value, reason);
    ElMessage.success('已驳回并通知举报人');
    rejectVisible.value = false;
    load();
  } catch (e) {
    console.error('驳回失败', e);
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>
