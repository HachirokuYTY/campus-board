<template>
  <div>
    <div class="mb-4 flex items-end justify-between">
      <div>
        <h1 class="page-title">任务管理</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">检索全站委托，处理下架与强制完结，异常任务可转审核或仲裁</p>
      </div>
      <span class="text-[12px] text-ink-400">共 <span class="num font-medium text-ink-600">{{ total }}</span> 条任务</span>
    </div>

    <FilterBar>
      <el-input v-model="filters.keyword" placeholder="任务标题 / 描述 / 任务ID" clearable class="!w-[240px]">
        <template #prefix><Search :size="14" class="text-ink-300" /></template>
      </el-input>

      <el-select v-model="filters.category" placeholder="任务分类" clearable class="!w-[130px]">
        <el-option v-for="c in CATEGORY_OPTIONS" :key="c" :label="`${c}`" :value="c" />
      </el-select>

      <el-select v-model="filters.status" placeholder="任务状态" clearable class="!w-[130px]">
        <el-option label="待接单" value="0" />
        <el-option label="进行中" value="2" />
        <el-option label="待验收" value="3" />
        <el-option label="已完成" value="4" />
        <el-option label="已取消" value="5" />
        <el-option label="纠纷中" value="dispute" />
      </el-select>

      <el-select v-model="filters.reviewStatus" placeholder="审核状态" clearable class="!w-[130px]">
        <el-option label="待审核" value="0" />
        <el-option label="已通过" value="1" />
        <el-option label="已驳回" value="2" />
      </el-select>

      <div class="flex items-center gap-2">
        <el-button @click="reset">重置</el-button>
        <el-button type="primary" plain @click="router.push('/task/review')">去审核工作台</el-button>
      </div>

      <template #more>
        <div class="flex items-center gap-1.5">
          <span class="text-[12px] text-ink-400">赏金</span>
          <el-input v-model="filters.amountMin" placeholder="最低" class="!w-[80px]" />
          <span class="text-ink-300">—</span>
          <el-input v-model="filters.amountMax" placeholder="最高" class="!w-[80px]" />
        </div>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="发布开始"
          end-placeholder="发布结束"
          value-format="YYYY-MM-DD"
          class="!w-[250px]"
        />
        <span class="text-[11.5px] text-ink-300">金额与日期支持组合筛选，列表默认按发布时间倒序</span>
      </template>
    </FilterBar>

    <BatchBar v-if="selectedIds.length" :count="selectedIds.length" @clear="clearSelection">
      <el-button
        v-perm="'task:offline'"
        type="primary"
        size="small"
        @click="openConfirm('batch')"
      >
        批量下架
      </el-button>
    </BatchBar>

    <div class="card overflow-hidden">
      <TableSkeleton v-if="loading" :rows="8" />
      <template v-else>
        <el-table
          ref="tableRef"
          :data="list"
          style="width: 100%"
          :row-style="{ height: '56px' }"
          @selection-change="onSelectionChange"
        >
          <el-table-column type="selection" width="44" />

          <el-table-column label="任务" min-width="220">
            <template #default="{ row }">
              <div class="flex items-center gap-2">
                <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#FAFAFA] text-[15px]">
                  {{ categoryEmoji(row.tags) }}
                </span>
                <div class="min-w-0">
                  <p class="truncate text-[13px] font-medium text-ink-900">{{ row.title }}</p>
                  <p class="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-400">
                    #{{ row.id }} · {{ row.tags || '未分类' }}
                    <span v-if="row.is_urgent" class="rounded bg-[#FDECEA] px-1 text-[10px] text-[#C93A2E]">急</span>
                  </p>
                </div>
              </div>
            </template>
          </el-table-column>

          <el-table-column label="发布者" width="136">
            <template #default="{ row }">
              <UserCell :name="row.publisher_name" :avatar="row.publisher_avatar" sub="发布者" />
            </template>
          </el-table-column>

          <el-table-column label="接单人" width="136">
            <template #default="{ row }">
              <UserCell
                v-if="row.receiver_name"
                :name="row.receiver_name"
                :avatar="row.receiver_avatar"
                sub="接单人"
              />
              <span v-else class="text-[12px] text-ink-300">等待接单</span>
            </template>
          </el-table-column>

          <el-table-column label="赏金" width="92" align="right">
            <template #default="{ row }"><MoneyText :value="row.budget" strong /></template>
          </el-table-column>

          <el-table-column label="状态" width="128">
            <template #default="{ row }">
              <div class="flex flex-wrap gap-1">
                <StatusTag type="task" :status="row.dispute_flag ? 6 : row.status" />
                <StatusTag v-if="Number(row.review_status) === 0" type="review" :status="0" />
                <StatusTag v-else-if="Number(row.review_status) === 2" type="review" :status="2" />
              </div>
            </template>
          </el-table-column>

          <el-table-column label="发布时间" width="132">
            <template #default="{ row }">
              <span class="num text-[12px] text-ink-400">{{ formatDateTime(row.created_at) }}</span>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="196" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openDrawer(row.id)">详情</el-button>
              <el-button
                v-if="Number(row.review_status) === 0"
                link
                size="small"
                @click="router.push({ path: '/task/review', query: { taskId: String(row.id) } })"
              >
                审核
              </el-button>
              <el-button
                v-if="row.status !== 5 && row.status !== 4"
                link
                size="small"
                class="!text-[#F5483B]"
                @click="openConfirm('offline', row.id)"
              >
                下架
              </el-button>
              <el-button
                v-if="row.receiver_id && row.status !== 4 && row.status !== 5"
                link
                size="small"
                @click="openConfirm('finish', row.id)"
              >
                强制完结
              </el-button>
            </template>
          </el-table-column>

          <template #empty>
            <EmptyState title="没有符合条件的任务" description="试试调整分类、状态或赏金区间" emoji="📋" />
          </template>
        </el-table>

        <div class="flex items-center justify-between border-t border-line px-4 py-3">
          <span class="text-[12px] text-ink-400">勾选多行可批量下架</span>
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

    <TaskDrawer v-model="drawerVisible" :task-id="activeId" @changed="load" />

    <ConfirmModal
      v-model="confirmVisible"
      :title="confirmMeta.title"
      :description="confirmMeta.description"
      :templates="confirmMeta.templates"
      :reason-label="confirmMeta.reasonLabel"
      :confirm-text="confirmMeta.confirmText"
      :notify="confirmMeta.notify"
      :loading="submitting"
      @confirm="submitConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineOptions, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Search } from 'lucide-vue-next';
import FilterBar from '@/components/FilterBar.vue';
import BatchBar from '@/components/BatchBar.vue';
import TableSkeleton from '@/components/TableSkeleton.vue';
import EmptyState from '@/components/EmptyState.vue';
import StatusTag from '@/components/StatusTag.vue';
import MoneyText from '@/components/MoneyText.vue';
import UserCell from '@/components/UserCell.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import TaskDrawer from './TaskDrawer.vue';
import { batchOffline, forceFinishTask, getTasks, offlineTask, type TaskRow } from '@/api/tasks';
import { formatDateTime } from '@/utils/format';
import { CATEGORY_OPTIONS, categoryEmoji } from '@/utils/taskMeta';

defineOptions({ name: 'TaskListView' });

type ConfirmKind = 'offline' | 'finish' | 'batch';

const route = useRoute();
const router = useRouter();

const filters = reactive({
  keyword: '',
  category: '',
  status: '',
  reviewStatus: '',
  amountMin: '',
  amountMax: '',
});
const dateRange = ref<[string, string] | null>(null);
const list = ref<TaskRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);
const loading = ref(true);
const selectedIds = ref<number[]>([]);
const tableRef = ref<any>(null);

const drawerVisible = ref(false);
const activeId = ref<number | null>(null);
const confirmVisible = ref(false);
const confirmKind = ref<ConfirmKind>('offline');
const confirmId = ref<number | null>(null);
const submitting = ref(false);

const CONFIRM_META = {
  offline: {
    title: '下架任务',
    description: '下架后任务将不再展示，发布者会收到站内通知。',
    templates: ['信息与实际不符', '疑似代考代写', '违禁品代购', '重复发布 / 广告', '涉嫌欺诈'],
    reasonLabel: '下架原因',
    confirmText: '确认下架',
    notify: { title: '任务已被下架', content: '《任务》因「{原因}」被平台下架，如有异议可联系客服。' },
  },
  batch: {
    title: '批量下架任务',
    description: '将对选中的任务统一执行下架，原因会写入每条任务的操作日志。',
    templates: ['批量清理违规信息', '活动结束统一下架', '疑似黑产批量发布', '信息不完整需重发'],
    reasonLabel: '批量下架原因',
    confirmText: '确认批量下架',
    notify: { title: '任务已被下架', content: '《任务》因「{原因}」被平台下架，如有异议可联系客服。' },
  },
  finish: {
    title: '强制完结任务',
    description: '将托管赏金结算给接单人并结束任务，此操作不可撤销。',
    templates: ['接单人已提交凭证，发布者失联', '双方协商一致，平台代为结算', '纠纷前置处理：服务已完成'],
    reasonLabel: '强制完结原因',
    confirmText: '确认强制完结',
    notify: { title: '委托已由平台强制完结', content: '平台因「{原因}」已强制完结该委托，托管赏金已结算。' },
  },
};

const confirmMeta = computed(() => CONFIRM_META[confirmKind.value]);

let timer: number | undefined;
watch(
  [
    () => filters.keyword,
    () => filters.category,
    () => filters.status,
    () => filters.reviewStatus,
    () => filters.amountMin,
    () => filters.amountMax,
    dateRange,
  ],
  () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      page.value = 1;
      load();
    }, 300);
  }
);

watch([page, size], () => load());

function params() {
  return {
    keyword: filters.keyword.trim(),
    category: filters.category,
    status: filters.status,
    reviewStatus: filters.reviewStatus,
    amountMin: filters.amountMin,
    amountMax: filters.amountMax,
    startDate: dateRange.value?.[0] || '',
    endDate: dateRange.value?.[1] || '',
    page: page.value,
    size: size.value,
  };
}

async function load() {
  loading.value = true;
  try {
    const res = await getTasks(params());
    list.value = res.list;
    total.value = res.total;
    selectedIds.value = [];
  } catch (e) {
    console.error('加载任务列表失败', e);
  } finally {
    loading.value = false;
  }
}

function reset() {
  filters.keyword = '';
  filters.category = '';
  filters.status = '';
  filters.reviewStatus = '';
  filters.amountMin = '';
  filters.amountMax = '';
  dateRange.value = null;
  page.value = 1;
  load();
}

function onSelectionChange(rows: TaskRow[]) {
  selectedIds.value = rows.map((r) => r.id);
}

function clearSelection() {
  selectedIds.value = [];
  tableRef.value?.clearSelection();
}

function openDrawer(id: number) {
  activeId.value = id;
  drawerVisible.value = true;
}

function openConfirm(kind: ConfirmKind, id?: number) {
  confirmKind.value = kind;
  confirmId.value = id || null;
  confirmVisible.value = true;
}

async function submitConfirm({ reason }: { reason: string }) {
  submitting.value = true;
  try {
    if (confirmKind.value === 'offline' && confirmId.value) await offlineTask(confirmId.value, reason);
    if (confirmKind.value === 'finish' && confirmId.value) await forceFinishTask(confirmId.value, reason);
    if (confirmKind.value === 'batch') await batchOffline(selectedIds.value, reason);
    ElMessage.success(`${confirmMeta.value.title}成功`);
    confirmVisible.value = false;
    clearSelection();
    load();
  } catch (e) {
    console.error('操作失败', e);
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  await load();
  const taskId = Number(route.query.taskId);
  if (taskId) openDrawer(taskId);
});
</script>
