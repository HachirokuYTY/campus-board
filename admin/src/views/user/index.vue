<template>
  <div>
    <div class="mb-4 flex items-end justify-between">
      <div>
        <h1 class="page-title">用户管理</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">查看用户资料、信用分与流水，处理警告、封禁与解封</p>
      </div>
      <div class="flex items-center gap-2 text-[12px] text-ink-400">
        <Users :size="14" />
        共 <span class="num font-medium text-ink-600">{{ total }}</span> 位用户
      </div>
    </div>

    <FilterBar>
      <el-input
        v-model="filters.keyword"
        placeholder="昵称 / 学号 / 手机号 / 用户ID"
        clearable
        class="!w-[260px]"
      >
        <template #prefix><Search :size="14" class="text-ink-300" /></template>
      </el-input>

      <el-select v-model="filters.verified" placeholder="认证状态" clearable class="!w-[130px]">
        <el-option label="已认证" value="1" />
        <el-option label="未认证" value="0" />
      </el-select>

      <el-select v-model="filters.status" placeholder="账号状态" clearable class="!w-[130px]">
        <el-option label="正常" value="normal" />
        <el-option label="已封禁" value="banned" />
      </el-select>

      <el-select v-model="filters.memberLevel" placeholder="会员等级" clearable class="!w-[130px]">
        <el-option label="普通会员" :value="0" />
        <el-option label="银牌会员" :value="1" />
        <el-option label="金牌会员" :value="2" />
      </el-select>

      <div class="flex items-center gap-2">
        <el-button @click="reset">重置</el-button>
        <el-button v-perm="'user:export'" :loading="exporting" @click="exportCsv">
          <Download :size="14" class="mr-1" />导出
        </el-button>
      </div>

      <template #more>
        <el-select v-model="filters.campus" placeholder="校区" clearable class="!w-[140px]">
          <el-option v-for="c in campusOptions" :key="c" :label="c" :value="c" />
        </el-select>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="注册开始"
          end-placeholder="注册结束"
          value-format="YYYY-MM-DD"
          class="!w-[250px]"
        />
        <span class="text-[11.5px] text-ink-300">支持按昵称、学号、手机号模糊搜索，导出最多 5000 条</span>
      </template>
    </FilterBar>

    <div class="card overflow-hidden">
      <TableSkeleton v-if="loading" :rows="8" />
      <template v-else>
        <el-table :data="list" style="width: 100%" :row-style="{ height: '56px' }" @row-dblclick="openDetail">
          <el-table-column label="用户" min-width="200">
            <template #default="{ row }">
              <UserCell :name="row.nickname" :avatar="row.avatar" :student-no="row.student_no" />
            </template>
          </el-table-column>

          <el-table-column label="认证" width="100">
            <template #default="{ row }">
              <StatusTag type="verify" :status="Number(row.verified)" />
            </template>
          </el-table-column>

          <el-table-column label="信用分" width="96" align="center">
            <template #default="{ row }">
              <span class="num text-[13px] font-semibold" :class="creditClass(row.credit_score)">
                {{ row.credit_score }}
              </span>
            </template>
          </el-table-column>

          <el-table-column label="余额" width="120" align="right">
            <template #default="{ row }"><MoneyText :value="row.balance" /></template>
          </el-table-column>

          <el-table-column label="成长值" width="96" align="right">
            <template #default="{ row }"><span class="num text-ink-600">{{ row.growth }}</span></template>
          </el-table-column>

          <el-table-column label="校区" width="100">
            <template #default="{ row }"><span class="text-ink-600">{{ row.campus || '主校区' }}</span></template>
          </el-table-column>

          <el-table-column label="注册时间" width="150">
            <template #default="{ row }"><span class="num text-[12px] text-ink-400">{{ formatDateTime(row.created_at) }}</span></template>
          </el-table-column>

          <el-table-column label="状态" width="96">
            <template #default="{ row }">
              <StatusTag type="user" :status="row.status || 'normal'" />
            </template>
          </el-table-column>

          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
              <el-button link size="small" @click="openAction(row, 'warn')">警告</el-button>
              <el-button
                v-if="row.status === 'banned'"
                link
                size="small"
                class="!text-[#3ECFA0]"
                @click="openAction(row, 'unban')"
              >
                解封
              </el-button>
              <el-button v-else link size="small" class="!text-[#F5483B]" @click="openAction(row, 'ban')">封禁</el-button>
            </template>
          </el-table-column>

          <template #empty>
            <EmptyState title="没有找到符合条件的用户" description="换个关键词，或清空筛选条件再看看" emoji="👥" />
          </template>
        </el-table>

        <div class="flex items-center justify-between border-t border-line px-4 py-3">
          <span class="text-[12px] text-ink-400">双击行可打开用户详情</span>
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

    <UserDrawer v-model="drawerVisible" :user-id="activeId" @changed="load" />

    <ConfirmModal
      v-model="actionVisible"
      :title="actionMeta.title"
      :description="actionMeta.description"
      :templates="actionMeta.templates"
      :reason-label="actionMeta.reasonLabel"
      :confirm-text="actionMeta.confirmText"
      :with-days="action === 'ban'"
      :with-credit="action === 'credit'"
      :notify="actionMeta.notify"
      :loading="submitting"
      @confirm="submitAction"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineOptions, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Download, Search, Users } from 'lucide-vue-next';
import FilterBar from '@/components/FilterBar.vue';
import TableSkeleton from '@/components/TableSkeleton.vue';
import UserCell from '@/components/UserCell.vue';
import StatusTag from '@/components/StatusTag.vue';
import MoneyText from '@/components/MoneyText.vue';
import EmptyState from '@/components/EmptyState.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import UserDrawer from './UserDrawer.vue';
import { adjustCredit, banUser, getUsers, unbanUser, warnUser, type UserRow } from '@/api/users';
import { formatDateTime } from '@/utils/format';
import { toQuery, downloadFile } from '@/utils/download';
import { USER_ACTION_META, type UserAction } from './actionConfig';

defineOptions({ name: 'UserListView' });

const route = useRoute();
const campusOptions = ['主校区', '老校区', '南校区'];

const filters = reactive({
  keyword: '',
  verified: '',
  status: '',
  memberLevel: '' as number | string,
  campus: '',
});
const dateRange = ref<[string, string] | null>(null);

const list = ref<UserRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);
const loading = ref(true);
const exporting = ref(false);

const drawerVisible = ref(false);
const activeId = ref<number | null>(null);

const actionVisible = ref(false);
const action = ref<UserAction>('warn');
const actionRow = ref<UserRow | null>(null);
const submitting = ref(false);

const actionMeta = computed(() => USER_ACTION_META[action.value]);

let timer: number | undefined;
watch(
  [() => filters.keyword, () => filters.verified, () => filters.status, () => filters.memberLevel, () => filters.campus, dateRange],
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
    verified: filters.verified,
    status: filters.status,
    memberLevel: filters.memberLevel,
    campus: filters.campus,
    startDate: dateRange.value?.[0] || '',
    endDate: dateRange.value?.[1] || '',
    page: page.value,
    size: size.value,
  };
}

async function load() {
  loading.value = true;
  try {
    const res = await getUsers(params());
    list.value = res.list;
    total.value = res.total;
  } catch (e) {
    console.error('加载用户列表失败', e);
  } finally {
    loading.value = false;
  }
}

function reset() {
  filters.keyword = '';
  filters.verified = '';
  filters.status = '';
  filters.memberLevel = '';
  filters.campus = '';
  dateRange.value = null;
  page.value = 1;
  load();
}

function creditClass(score: number) {
  if (score >= 110) return 'text-[#1F9E7A]';
  if (score >= 90) return 'text-brand-500';
  if (score >= 70) return 'text-[#B77E00]';
  return 'text-[#C93A2E]';
}

function openDetail(row: UserRow) {
  activeId.value = row.id;
  drawerVisible.value = true;
}

function openAction(row: UserRow, type: 'warn' | 'ban' | 'unban' | 'credit') {
  actionRow.value = row;
  action.value = type;
  actionVisible.value = true;
}

async function submitAction({ reason, days, delta }: { reason: string; days: number; delta: number }) {
  const row = actionRow.value;
  if (!row) return;
  submitting.value = true;
  try {
    if (action.value === 'warn') await warnUser(row.id, reason);
    if (action.value === 'ban') await banUser(row.id, days, reason);
    if (action.value === 'unban') await unbanUser(row.id, reason);
    if (action.value === 'credit') await adjustCredit(row.id, delta, reason);
    ElMessage.success(`${actionMeta.value.title}成功`);
    actionVisible.value = false;
    load();
  } catch (e) {
    console.error('操作失败', e);
  } finally {
    submitting.value = false;
  }
}

async function exportCsv() {
  exporting.value = true;
  try {
    const query = toQuery({ ...params(), page: undefined, size: undefined });
    await downloadFile(`/api/admin/users/export${query}`, `users_${Date.now()}.csv`);
  } finally {
    exporting.value = false;
  }
}

onMounted(async () => {
  await load();
  const userId = Number(route.query.userId);
  if (userId) {
    activeId.value = userId;
    drawerVisible.value = true;
  }
});
</script>
