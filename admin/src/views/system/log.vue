<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">操作日志</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">后台所有写操作都会留痕，包含操作人、对象、金额与原因，仅可查看不可删除</p>
      </div>
      <span class="text-[12px] text-ink-400">共 <b class="num text-ink-600">{{ total }}</b> 条记录</span>
    </div>

    <FilterBar>
      <el-input v-model="filters.keyword" placeholder="动作 / 对象ID / 原因 / 操作人" clearable class="!w-[260px]">
        <template #prefix><Search :size="14" class="text-ink-300" /></template>
      </el-input>
      <el-select v-model="filters.module" placeholder="模块" clearable class="!w-[140px]">
        <el-option v-for="m in modules" :key="m" :label="m" :value="m" />
      </el-select>
      <el-select v-model="filters.adminId" placeholder="操作人" clearable class="!w-[140px]">
        <el-option v-for="a in admins" :key="a.admin_id" :label="a.admin_name" :value="a.admin_id" />
      </el-select>
      <el-button @click="reset">重置</el-button>
      <template #more>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          value-format="YYYY-MM-DD"
          class="!w-[250px]"
        />
        <span class="text-[11.5px] text-ink-300">日志由后端统一写入，不可篡改与删除</span>
      </template>
    </FilterBar>

    <div class="card overflow-hidden">
      <TableSkeleton v-if="loading" :rows="8" />
      <template v-else>
        <el-table :data="list" style="width: 100%" :row-style="{ height: '56px' }">
          <el-table-column label="时间" width="160">
            <template #default="{ row }">
              <span class="num text-[12px] text-ink-600">{{ formatDateTime(row.created_at) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作人" width="120">
            <template #default="{ row }">
              <span class="text-[12.5px] text-ink-900">{{ row.admin_name || '系统' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="模块" width="110">
            <template #default="{ row }">
              <span class="rounded bg-[#FAFAFA] px-2 py-1 text-[11.5px] text-ink-600">{{ row.module }}</span>
            </template>
          </el-table-column>
          <el-table-column label="动作" min-width="140">
            <template #default="{ row }">
              <span class="text-[12.5px] font-medium text-ink-900">{{ row.action }}</span>
            </template>
          </el-table-column>
          <el-table-column label="对象" width="150">
            <template #default="{ row }">
              <span class="num text-[12px] text-ink-500">{{ row.target_type }} #{{ row.target_id }}</span>
            </template>
          </el-table-column>
          <el-table-column label="金额" width="110" align="right">
            <template #default="{ row }">
              <MoneyText v-if="row.amount" :value="row.amount" />
              <span v-else class="text-[12px] text-ink-300">—</span>
            </template>
          </el-table-column>
          <el-table-column label="原因" min-width="220">
            <template #default="{ row }">
              <span class="line-clamp-1 text-[12px] text-ink-600">{{ row.reason || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="IP" width="130">
            <template #default="{ row }">
              <span class="num text-[11.5px] text-ink-400">{{ row.ip || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openDetail(row.id)">详情</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <EmptyState title="没有符合条件的日志" emoji="📜" />
          </template>
        </el-table>

        <div class="flex items-center justify-between border-t border-line px-4 py-3">
          <span class="text-[12px] text-ink-400">建议定期导出归档，当前无需手动清理</span>
          <el-pagination
            v-model:current-page="page"
            v-model:page-size="size"
            :total="total"
            :page-sizes="[20, 50, 100]"
            layout="sizes, prev, pager, next, total"
            background
          />
        </div>
      </template>
    </div>

    <LogDrawer v-model="drawerVisible" :log-id="activeId" />
  </div>
</template>

<script setup lang="ts">
import { defineOptions, onMounted, reactive, ref, watch } from 'vue';
import { Search } from 'lucide-vue-next';
import FilterBar from '@/components/FilterBar.vue';
import TableSkeleton from '@/components/TableSkeleton.vue';
import EmptyState from '@/components/EmptyState.vue';
import MoneyText from '@/components/MoneyText.vue';
import LogDrawer from './LogDrawer.vue';
import { getLogs, type LogRow } from '@/api/system';
import { formatDateTime } from '@/utils/format';

defineOptions({ name: 'SystemLogView' });

const filters = reactive({ keyword: '', module: '', adminId: '' as number | string });
const dateRange = ref<[string, string] | null>(null);
const list = ref<LogRow[]>([]);
const total = ref(0);
const modules = ref<string[]>([]);
const admins = ref<{ admin_id: number; admin_name: string }[]>([]);
const page = ref(1);
const size = ref(20);
const loading = ref(true);
const drawerVisible = ref(false);
const activeId = ref<number | null>(null);

let timer: number | undefined;
watch(
  [() => filters.keyword, () => filters.module, () => filters.adminId, dateRange],
  () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      page.value = 1;
      load();
    }, 300);
  }
);
watch([page, size], () => load());

async function load() {
  loading.value = true;
  try {
    const res = await getLogs({
      ...filters,
      keyword: filters.keyword.trim(),
      startDate: dateRange.value?.[0] || '',
      endDate: dateRange.value?.[1] || '',
      page: page.value,
      size: size.value,
    });
    list.value = res.list;
    total.value = res.total;
    modules.value = res.modules;
    admins.value = res.admins;
  } catch (e) {
    console.error('加载操作日志失败', e);
  } finally {
    loading.value = false;
  }
}

function reset() {
  filters.keyword = '';
  filters.module = '';
  filters.adminId = '';
  dateRange.value = null;
  page.value = 1;
  load();
}

function openDetail(id: number) {
  activeId.value = id;
  drawerVisible.value = true;
}

onMounted(load);
</script>
