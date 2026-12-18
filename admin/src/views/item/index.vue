<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">闲置市场</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">审核在售商品，处理违规下架与恢复，维护校园二手交易秩序</p>
      </div>
      <div class="flex items-center gap-3 text-[12px] text-ink-400">
        <span>共 <b class="num text-ink-600">{{ total }}</b> 件商品</span>
        <span class="rounded-full bg-[#FFF7E6] px-2 py-1 text-[#B77E00]">违规商品下架后不可恢复，请谨慎操作</span>
      </div>
    </div>

    <FilterBar>
      <el-input v-model="filters.keyword" placeholder="商品标题 / 描述 / ID" clearable class="!w-[240px]">
        <template #prefix><Search :size="14" class="text-ink-300" /></template>
      </el-input>
      <el-select v-model="filters.category" placeholder="分类" clearable class="!w-[130px]">
        <el-option v-for="c in CATEGORIES" :key="c" :label="c" :value="c" />
      </el-select>
      <el-select v-model="filters.status" placeholder="状态" clearable class="!w-[130px]">
        <el-option label="在售" :value="0" />
        <el-option label="已下架" :value="1" />
        <el-option label="平台下架" :value="2" />
      </el-select>
      <div class="flex items-center gap-2">
        <el-button @click="reset">重置</el-button>
      </div>
      <template #more>
        <div class="flex items-center gap-1.5">
          <span class="text-[12px] text-ink-400">价格</span>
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
      </template>
    </FilterBar>

    <BatchBar v-if="selectedIds.length" :count="selectedIds.length" @clear="clearSelection">
      <el-button v-perm="'item:offline'" type="primary" size="small" @click="openConfirm('batch')">批量下架</el-button>
    </BatchBar>

    <div class="card overflow-hidden">
      <TableSkeleton v-if="loading" :rows="8" />
      <template v-else>
        <el-table ref="tableRef" :data="list" style="width: 100%" :row-style="{ height: '64px' }" @selection-change="onSelect">
          <el-table-column type="selection" width="44" />
          <el-table-column label="商品" min-width="250">
            <template #default="{ row }">
              <div class="flex items-center gap-2.5">
                <img
                  v-if="row.cover"
                  :src="assetUrl(row.cover)"
                  alt=""
                  class="h-11 w-11 shrink-0 rounded-lg border border-line object-cover"
                />
                <span v-else class="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[#FAFAFA] text-[16px]">🛍️</span>
                <div class="min-w-0">
                  <p class="truncate text-[13px] font-medium text-ink-900">{{ row.title }}</p>
                  <p class="mt-0.5 text-[11px] text-ink-400">#{{ row.id }} · {{ row.category }} · {{ conditionText(row.condition_level) }}</p>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="卖家" width="150">
            <template #default="{ row }">
              <UserCell :name="row.seller_name" :avatar="row.seller_avatar" :student-no="row.seller_no" sub="卖家" />
            </template>
          </el-table-column>
          <el-table-column label="价格" width="110" align="right">
            <template #default="{ row }">
              <MoneyText currency :value="row.price" strong />
              <p v-if="row.original_price > row.price" class="num text-[11px] text-ink-300 line-through">¥{{ row.original_price }}</p>
            </template>
          </el-table-column>
          <el-table-column label="浏览" width="80" align="right">
            <template #default="{ row }"><span class="num text-[12px] text-ink-400">{{ row.views }}</span></template>
          </el-table-column>
          <el-table-column label="状态" width="110">
            <template #default="{ row }"><StatusTag type="item" :status="row.status" /></template>
          </el-table-column>
          <el-table-column label="发布时间" width="130">
            <template #default="{ row }">
              <span class="num text-[12px] text-ink-400">{{ formatDateTime(row.created_at) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openDrawer(row.id)">详情</el-button>
              <el-button v-if="row.status !== 2" v-perm="'item:offline'" link size="small" class="!text-[#F5483B]" @click="openConfirm('offline', row.id)">
                下架
              </el-button>
              <el-button v-else v-perm="'item:offline'" link size="small" class="!text-[#3ECFA0]" @click="restore(row.id)">
                恢复
              </el-button>
              <el-button v-perm="'item:delete'" link size="small" class="!text-[#F5483B]" @click="openConfirm('delete', row.id)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <EmptyState title="没有符合条件的商品" description="换个关键词或清空筛选再试试" emoji="🛍️" />
          </template>
        </el-table>

        <div class="flex items-center justify-between border-t border-line px-4 py-3">
          <span class="text-[12px] text-ink-400">违规商品下架后卖家会收到站内通知</span>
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

    <ItemDrawer v-model="drawerVisible" :item-id="activeId" @changed="load" />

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
import { useRoute } from 'vue-router';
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
import ItemDrawer from './ItemDrawer.vue';
import { batchOfflineItems, deleteItem, getItems, offlineItem, restoreItem, type ItemRow } from '@/api/items';
import { assetUrl, formatDateTime } from '@/utils/format';

defineOptions({ name: 'ItemListView' });

const route = useRoute();
const CATEGORIES = ['教材书籍', '生活用品', '数码电子', '运动户外', '服饰鞋包', '其他'];
const CONDITION = ['', '全新', '几乎全新', '轻微使用痕迹', '明显使用痕迹'];

const filters = reactive({ keyword: '', category: '', status: '' as number | string, amountMin: '', amountMax: '' });
const dateRange = ref<[string, string] | null>(null);
const list = ref<ItemRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);
const loading = ref(true);
const selectedIds = ref<number[]>([]);
const tableRef = ref<any>(null);
const drawerVisible = ref(false);
const activeId = ref<number | null>(null);
const confirmVisible = ref(false);
const confirmKind = ref<'offline' | 'batch' | 'delete'>('offline');
const confirmId = ref<number | null>(null);
const submitting = ref(false);

const CONFIRM = {
  offline: {
    title: '下架商品',
    description: '下架后商品将从闲置市场移除，卖家会收到站内通知。',
    templates: ['疑似翻新机 / 虚假描述', '违禁品或违规品类', '价格与实物严重不符', '重复发布 / 广告引流'],
    reasonLabel: '下架原因',
    confirmText: '确认下架',
    notify: { title: '闲置商品已被下架', content: '你发布的商品因「{原因}」已被平台下架，可修改后重新发布。' },
  },
  batch: {
    title: '批量下架商品',
    description: '将对选中商品统一执行下架，并通知对应卖家。',
    templates: ['批量清理违规内容', '同款商品重复铺货', '活动结束统一下架'],
    reasonLabel: '批量下架原因',
    confirmText: '确认批量下架',
    notify: { title: '闲置商品已被下架', content: '你发布的商品因「{原因}」已被平台下架。' },
  },
  delete: {
    title: '删除商品',
    description: '删除后不可恢复，商品与收藏记录会被一并清理。',
    templates: ['违规内容，需彻底删除', '卖家申请删除', '历史测试数据清理'],
    reasonLabel: '删除原因',
    confirmText: '确认删除',
    notify: null,
  },
};
const confirmMeta = computed(() => CONFIRM[confirmKind.value]);

let timer: number | undefined;
watch(
  [() => filters.keyword, () => filters.category, () => filters.status, () => filters.amountMin, () => filters.amountMax, dateRange],
  () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      page.value = 1;
      load();
    }, 300);
  }
);
watch([page, size], () => load());

function conditionText(level: number) {
  return CONDITION[level] || '未标注';
}

async function load() {
  loading.value = true;
  try {
    const res = await getItems({
      ...filters,
      keyword: filters.keyword.trim(),
      startDate: dateRange.value?.[0] || '',
      endDate: dateRange.value?.[1] || '',
      page: page.value,
      size: size.value,
    });
    list.value = res.list;
    total.value = res.total;
    selectedIds.value = [];
  } catch (e) {
    console.error('加载闲置商品失败', e);
  } finally {
    loading.value = false;
  }
}

function reset() {
  filters.keyword = '';
  filters.category = '';
  filters.status = '';
  filters.amountMin = '';
  filters.amountMax = '';
  dateRange.value = null;
  page.value = 1;
  load();
}

function onSelect(rows: ItemRow[]) {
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

function openConfirm(kind: 'offline' | 'batch' | 'delete', id?: number) {
  confirmKind.value = kind;
  confirmId.value = id || null;
  confirmVisible.value = true;
}

async function submitConfirm({ reason }: { reason: string }) {
  submitting.value = true;
  try {
    if (confirmKind.value === 'offline' && confirmId.value) await offlineItem(confirmId.value, reason);
    if (confirmKind.value === 'delete' && confirmId.value) await deleteItem(confirmId.value, reason);
    if (confirmKind.value === 'batch') await batchOfflineItems(selectedIds.value, reason);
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

async function restore(id: number) {
  try {
    await restoreItem(id);
    ElMessage.success('已恢复上架');
    load();
  } catch (e) {
    console.error('恢复失败', e);
  }
}

onMounted(async () => {
  await load();
  const itemId = Number(route.query.itemId);
  if (itemId) openDrawer(itemId);
});
</script>
