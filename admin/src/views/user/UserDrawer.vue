<template>
  <DrawerShell v-model="visible" :title="user?.nickname || '用户详情'" :subtitle="subtitle" size="640px">
    <div v-if="loading" class="space-y-3">
      <div class="card h-[132px] p-4">
        <div class="skeleton-bar h-12 w-12 rounded-full" />
        <div class="skeleton-bar mt-3 h-3.5 w-40 rounded" />
      </div>
      <div class="card h-[300px] p-4" />
    </div>

    <template v-else-if="user">
      <div class="card flex items-start gap-4 p-4">
        <img
          v-if="user.avatar"
          :src="assetUrl(user.avatar)"
          alt=""
          class="h-14 w-14 rounded-2xl border border-[#F0F1F3] object-cover"
        />
        <span v-else class="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-lg font-medium text-brand-500">
          {{ (user.nickname || '用').slice(0, 1) }}
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <p class="text-[16px] font-semibold text-ink-900">{{ user.nickname || '未命名用户' }}</p>
            <StatusTag type="user" :status="userStatus" />
            <StatusTag type="member" :status="user.member_level" />
          </div>
          <p class="mt-1 text-[12px] text-ink-400">
            ID {{ user.id }} · 学号 {{ user.student_no || '未填写' }} · {{ user.campus || '主校区' }}
          </p>
          <div class="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-ink-400">
            <span>发布 <b class="num text-ink-900">{{ stats.published || 0 }}</b> 单</span>
            <span>接单 <b class="num text-ink-900">{{ stats.received || 0 }}</b> 单</span>
            <span>订单 <b class="num text-ink-900">{{ stats.orderCount || 0 }}</b> 笔</span>
            <span>纠纷 <b class="num text-ink-900">{{ stats.disputeCount || 0 }}</b> 次</span>
            <span>被举报 <b class="num text-ink-900">{{ stats.reportCount || 0 }}</b> 次</span>
          </div>
        </div>

        <CreditRing :value="user.credit_score" :size="92" />
      </div>

      <div class="card mt-3 px-4 pb-4 pt-2">
        <el-tabs v-model="tab" @tab-change="loadTab">
          <el-tab-pane label="基本资料" name="basic">
            <dl class="grid grid-cols-2 gap-x-6 gap-y-3 text-[12.5px]">
              <div v-for="item in basicInfo" :key="item.label" class="flex justify-between gap-3 border-b border-dashed border-[#F0F1F3] pb-2">
                <dt class="shrink-0 text-ink-400">{{ item.label }}</dt>
                <dd class="truncate text-right text-ink-900">{{ item.value }}</dd>
              </div>
            </dl>
          </el-tab-pane>

          <el-tab-pane label="认证材料" name="verify">
            <div v-if="!records.length" class="py-8"><EmptyState title="尚未提交认证" emoji="🎓" /></div>
            <div v-else class="space-y-3">
              <div v-for="record in records" :key="record.id" class="rounded-xl border border-line p-3">
                <div class="flex items-center justify-between text-[12px]">
                  <span class="text-ink-600">{{ record.real_name }} · {{ record.student_no }}</span>
                  <StatusTag type="verify" :status="record.status" />
                </div>
                <p class="mt-1 text-[11.5px] text-ink-400">
                  {{ record.school }} · {{ record.department }} · 提交于 {{ formatDateTime(record.submitted_at) }}
                </p>
                <div class="mt-2 flex gap-2">
                  <el-image
                    v-for="img in split(record.card_images)"
                    :key="img"
                    :src="img"
                    :preview-src-list="split(record.card_images)"
                    fit="cover"
                    class="h-24 w-36 rounded-lg border border-line"
                  />
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="积分余额流水" name="flows">
            <div v-if="!records.length" class="py-8"><EmptyState title="暂无流水记录" emoji="💰" /></div>
            <ul v-else class="divide-y divide-[#F2F3F5]">
              <li v-for="record in records" :key="record.id" class="flex items-center justify-between py-2.5 text-[12.5px]">
                <div class="min-w-0">
                  <p class="truncate text-ink-900">{{ record.title || `订单 ${record.order_no}` }}</p>
                  <p class="mt-0.5 text-[11px] text-ink-400">{{ record.direction }} · {{ formatDateTime(record.paid_at || record.settled_at) }}</p>
                </div>
                <div class="flex items-center gap-3">
                  <StatusTag type="order" :status="record.status" />
                  <MoneyText :value="record.amount" strong />
                </div>
              </li>
            </ul>
          </el-tab-pane>

          <el-tab-pane label="发布历史" name="published">
            <TaskRecords :records="records" empty="还没有发布过委托" />
          </el-tab-pane>

          <el-tab-pane label="接单历史" name="received">
            <TaskRecords :records="records" empty="还没有接过单" />
          </el-tab-pane>

          <el-tab-pane label="处罚记录" name="penalties">
            <div v-if="!records.length" class="py-8"><EmptyState title="没有处罚记录" description="该用户信用表现良好" emoji="🛡️" /></div>
            <ul v-else class="space-y-2">
              <li v-for="log in records" :key="log.id" class="rounded-xl border border-line px-3 py-2.5">
                <div class="flex items-center justify-between text-[12.5px]">
                  <span class="font-medium text-ink-900">{{ log.action }}</span>
                  <span class="text-[11px] text-ink-400">{{ formatDateTime(log.created_at) }}</span>
                </div>
                <p class="mt-1 text-[12px] text-ink-600">{{ log.reason || '未填写原因' }}</p>
                <p class="mt-1 text-[11px] text-ink-300">操作人：{{ log.admin_name || '系统' }} · {{ log.module }}</p>
              </li>
            </ul>
          </el-tab-pane>
        </el-tabs>
      </div>
    </template>

    <template #footer>
      <el-button @click="openAction('warn')">警告</el-button>
      <el-button v-if="userStatus === 'banned'" class="!text-[#3ECFA0]" @click="openAction('unban')">解封</el-button>
      <el-button v-else class="!text-[#F5483B]" @click="openAction('ban')">封禁</el-button>
      <el-button type="primary" @click="openAction('credit')">信用分调整</el-button>
    </template>
  </DrawerShell>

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
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import DrawerShell from '@/components/DrawerShell.vue';
import StatusTag from '@/components/StatusTag.vue';
import CreditRing from '@/components/CreditRing.vue';
import MoneyText from '@/components/MoneyText.vue';
import EmptyState from '@/components/EmptyState.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import TaskRecords from './TaskRecords.vue';
import { adjustCredit, banUser, getUser, getUserTab, unbanUser, warnUser, type UserRow } from '@/api/users';
import { assetUrl, formatDateTime, maskPhone } from '@/utils/format';
import { USER_ACTION_META, type UserAction } from './actionConfig';

const props = defineProps<{ userId: number | null }>();
const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{ (e: 'changed'): void }>();

const user = ref<(UserRow & Record<string, any>) | null>(null);
const stats = ref<Record<string, number>>({});
const loading = ref(false);
const tab = ref('basic');
const records = ref<any[]>([]);
const action = ref<UserAction>('warn');
const actionVisible = ref(false);
const submitting = ref(false);

const userStatus = computed(() => (user.value?.ban_until && new Date(user.value.ban_until) > new Date() ? 'banned' : 'normal'));
const subtitle = computed(() => (user.value ? `注册于 ${formatDateTime(user.value.created_at)} · ${user.value.school || '未填写学校'}` : ''));
const actionMeta = computed(() => USER_ACTION_META[action.value]);

const basicInfo = computed(() => {
  const u = user.value;
  if (!u) return [];
  return [
    { label: '用户 ID', value: u.id },
    { label: '真实姓名', value: u.real_name || '未认证' },
    { label: '学号', value: u.student_no || '未填写' },
    { label: '手机号', value: maskPhone(u.phone) },
    { label: '学校', value: u.school || '未填写' },
    { label: '院系', value: u.department || '未填写' },
    { label: '校区', value: u.campus || '主校区' },
    { label: '会员等级', value: ['普通会员', '银牌会员', '金牌会员'][Number(u.member_level)] || '普通会员' },
    { label: '积分余额', value: `${Number(u.balance || 0).toFixed(2)} 积分` },
    { label: '成长值', value: u.growth },
    { label: '评分', value: u.rating },
    { label: '封禁至', value: u.ban_until ? formatDateTime(u.ban_until) : '未封禁' },
  ];
});

function split(text?: string | null) {
  return String(text || '').split(',').filter(Boolean);
}

async function loadDetail() {
  if (!props.userId) return;
  loading.value = true;
  try {
    const data = await getUser(props.userId);
    user.value = data.user;
    stats.value = data.stats || {};
    await loadTab(tab.value);
  } catch (e) {
    console.error('加载用户详情失败', e);
  } finally {
    loading.value = false;
  }
}

async function loadTab(name: string | number) {
  if (!props.userId) return;
  const key = String(name);
  if (key === 'basic') {
    records.value = [];
    return;
  }
  const tabKey = key === 'verify' ? 'verify' : key === 'flows' ? 'flows' : key;
  try {
    records.value = await getUserTab(props.userId, tabKey);
  } catch (e) {
    console.error('加载 Tab 数据失败', e);
    records.value = [];
  }
}

watch(visible, (value) => {
  if (value && props.userId) {
    tab.value = 'basic';
    loadDetail();
  }
});

function openAction(type: UserAction) {
  action.value = type;
  actionVisible.value = true;
}

async function submitAction({ reason, days, delta }: { reason: string; days: number; delta: number }) {
  if (!props.userId) return;
  submitting.value = true;
  try {
    if (action.value === 'warn') await warnUser(props.userId, reason);
    if (action.value === 'ban') await banUser(props.userId, days, reason);
    if (action.value === 'unban') await unbanUser(props.userId, reason);
    if (action.value === 'credit') await adjustCredit(props.userId, delta, reason);
    ElMessage.success(`${actionMeta.value.title}成功`);
    actionVisible.value = false;
    emit('changed');
    loadDetail();
  } catch (e) {
    console.error('操作失败', e);
  } finally {
    submitting.value = false;
  }
}
</script>
