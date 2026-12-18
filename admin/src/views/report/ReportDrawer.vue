<template>
  <DrawerShell v-model="visible" :title="`举报工单 #${reportId || ''}`" :subtitle="data?.report?.type_text || ''" size="640px">
    <div v-if="loading" class="space-y-3">
      <div class="card h-[140px] p-4" />
      <div class="card h-[200px] p-4" />
    </div>

    <template v-else-if="data">
      <div class="card p-4">
        <div class="flex flex-wrap items-center gap-2">
          <StatusTag type="report" :status="data.report.status" />
          <span class="rounded bg-[#FFF1EA] px-2 py-[3px] text-[11.5px] text-[#C2410C]">{{ data.report.type_text }}</span>
          <span class="ml-auto text-[11px] text-ink-400">{{ formatDateTime(data.report.created_at) }}</span>
        </div>
        <p class="mt-2.5 rounded-lg bg-[#FAFAFA] p-3 text-[12.5px] leading-6 text-ink-700">
          {{ data.report.content_snapshot }}
        </p>
        <div class="mt-2.5 flex items-center gap-2 text-[11.5px] text-ink-400">
          <span>举报人：</span>
          <UserCell :name="data.report.reporter_name" :avatar="data.report.reporter_avatar" :student-no="data.report.reporter_no" />
        </div>
        <div v-if="data.report.result" class="mt-3 rounded-lg border border-[#D9F0E7] bg-[#F4FBF8] p-2.5">
          <p class="text-[12px] text-[#1F9E7A]">处理结果：{{ data.report.result }}</p>
          <p v-if="data.report.penalty" class="mt-1 text-[11.5px] text-[#1F9E7A]">处罚联动：{{ data.report.penalty }}</p>
        </div>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="card p-3.5">
          <p class="text-[11.5px] text-ink-400">被举报对象</p>
          <p class="mt-1.5 text-[12.5px] font-medium text-ink-900">{{ data.target?.title || '对象已删除' }}</p>
          <p class="mt-0.5 text-[11px] text-ink-400">{{ targetTypeText }} #{{ data.report.target_id }}</p>
          <el-button
            v-if="data.report.target_type === 'task' || data.report.target_type === 'item'"
            link
            type="primary"
            size="small"
            class="!mt-2 !p-0"
            @click="goTarget"
          >
            查看对象详情
          </el-button>
        </div>
        <div class="card p-3.5">
          <p class="text-[11.5px] text-ink-400">被举报人</p>
          <div v-if="data.owner" class="mt-1.5">
            <UserCell :name="data.owner.nickname" :avatar="data.owner.avatar" :student-no="data.owner.student_no" sub="被举报账号" />
            <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-400">
              <span>信用分 <b class="text-ink-900">{{ data.owner.credit_score }}</b></span>
              <span>积分余额 <b class="num text-ink-900">{{ Number(data.owner.balance).toFixed(2) }} 积分</b></span>
              <span>历史举报 <b class="text-ink-900">{{ data.ownerReports }}</b> 次</span>
            </div>
            <p v-if="data.owner.ban_until" class="mt-1 text-[11px] text-[#C93A2E]">封禁至 {{ formatDateTime(data.owner.ban_until) }}</p>
          </div>
          <p v-else class="mt-2 text-[12px] text-ink-300">未找到关联账号</p>
        </div>
      </div>

      <div class="card mt-3 p-4">
        <div class="flex items-center justify-between">
          <p class="text-[13px] font-semibold text-ink-900">同一对象的历史举报</p>
          <span class="text-[11px] text-ink-400">{{ data.history.length }} 条</span>
        </div>
        <div v-if="!data.history.length" class="py-3 text-center text-[12px] text-ink-300">暂无其他举报</div>
        <div v-else class="mt-2 space-y-1.5">
          <div v-for="h in data.history" :key="h.id" class="flex items-center justify-between rounded-lg border border-line px-3 py-2">
            <div class="min-w-0">
              <p class="truncate text-[12px] text-ink-700">{{ h.snapshot }}</p>
              <p class="mt-0.5 text-[11px] text-ink-400">#{{ h.id }} · {{ formatDateTime(h.created_at) }}</p>
            </div>
            <StatusTag type="report" :status="h.status" />
          </div>
        </div>
      </div>

      <div v-if="data.report.status < 2" class="card mt-3 p-4">
        <p class="text-[13px] font-semibold text-ink-900">核实处理</p>

        <div class="mt-3">
          <p class="mb-1.5 text-[12px] text-ink-400">处理结论</p>
          <el-select v-model="form.result" placeholder="请选择处理结论" class="!w-full">
            <el-option v-for="r in RESULTS" :key="r" :label="r" :value="r" />
          </el-select>
        </div>

        <div class="mt-3">
          <p class="mb-1.5 text-[12px] text-ink-400">处罚联动（作用于被举报人）</p>
          <el-checkbox-group v-model="form.penalties">
            <el-checkbox value="warn">发送警告通知</el-checkbox>
            <el-checkbox value="credit">扣 10 信用分</el-checkbox>
            <el-checkbox value="ban">封禁 7 天</el-checkbox>
          </el-checkbox-group>
        </div>

        <div v-if="canOffline" class="mt-3 flex items-center justify-between rounded-lg bg-[#FAFAFA] px-3 py-2">
          <div>
            <p class="text-[12.5px] text-ink-700">同时下架被举报{{ data.report.target_type === 'task' ? '任务' : '商品' }}</p>
            <p class="mt-0.5 text-[11px] text-ink-400">违规内容应立即从 C 端隐藏</p>
          </div>
          <el-switch v-model="form.offlineTarget" />
        </div>

        <div class="mt-3">
          <p class="mb-1.5 text-[12px] text-ink-400">处理说明（必填，双方可见）</p>
          <div class="mb-2 flex flex-wrap gap-1.5">
            <button
              v-for="t in REASONS"
              :key="t"
              type="button"
              class="rounded-full border px-2.5 py-1 text-[11.5px] transition-colors"
              :class="form.reason === t ? 'border-brand-300 bg-brand-50 text-brand-600' : 'border-line text-ink-600 hover:border-brand-200'"
              @click="form.reason = t"
            >
              {{ t }}
            </button>
          </div>
          <el-input v-model="form.reason" type="textarea" :rows="3" maxlength="300" show-word-limit placeholder="说明核实过程与判定依据" />
        </div>
      </div>
    </template>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button
        v-if="data && data.report.status < 2"
        type="primary"
        :disabled="!auth.can('report:handle')"
        :loading="submitting"
        @click="submit"
      >
        提交处理结果
      </el-button>
    </template>
  </DrawerShell>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import DrawerShell from '@/components/DrawerShell.vue';
import StatusTag from '@/components/StatusTag.vue';
import UserCell from '@/components/UserCell.vue';
import { getReport, handleReport } from '@/api/reports';
import { formatDateTime } from '@/utils/format';
import { useAuthStore } from '@/stores/auth';

const props = defineProps<{ reportId: number | null }>();
const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{ (e: 'changed'): void }>();
const router = useRouter();
const auth = useAuthStore();

const RESULTS = [
  '违规成立，内容已删除',
  '违规成立，已警告整改',
  '欺诈属实，已冻结账号',
  '内容合规，举报不成立',
  '双方误会，已协调解决',
];
const REASONS = [
  '内容违反《校园委托平台规则》',
  '聊天记录存在诱导线下转账',
  '商品描述与实物严重不符',
  '证据不足，未发现违规',
];

const data = ref<any>(null);
const loading = ref(false);
const submitting = ref(false);
const form = reactive({ result: '', penalties: [] as string[], offlineTarget: true, reason: '' });

const targetTypeText = computed(() => {
  const t = data.value?.report?.target_type;
  return { task: '任务', item: '商品', user: '用户', comment: '评论' }[t as string] || t;
});
const canOffline = computed(() => ['task', 'item'].includes(data.value?.report?.target_type));

async function load() {
  if (!props.reportId) return;
  loading.value = true;
  try {
    data.value = await getReport(props.reportId);
    form.result = '';
    form.penalties = [];
    form.offlineTarget = true;
    form.reason = '';
  } catch (e) {
    console.error('加载工单详情失败', e);
  } finally {
    loading.value = false;
  }
}

watch(visible, (v) => {
  if (v) load();
});

function goTarget() {
  if (!data.value) return;
  const { target_type, target_id } = data.value.report;
  visible.value = false;
  if (target_type === 'task') router.push({ path: '/task', query: { taskId: String(target_id) } });
  if (target_type === 'item') router.push({ path: '/item', query: { itemId: String(target_id) } });
}

async function submit() {
  if (!data.value) return;
  if (!form.result) return ElMessage.warning('请选择处理结论');
  if (!form.reason.trim()) return ElMessage.warning('请填写处理说明');

  const penaltyText = form.penalties.length
    ? form.penalties.map((p) => ({ warn: '发送警告', credit: '扣 10 信用分', ban: '封禁 7 天' }[p])).join('、')
    : '无额外处罚';
  try {
    await ElMessageBox.confirm(
      `处理结论：${form.result}\n处罚：${penaltyText}\n${form.offlineTarget && canOffline.value ? '将同时下架被举报对象\n' : ''}提交后会通知举报人与被举报人，确认吗？`,
      '确认提交处理结果',
      { confirmButtonText: '确认提交', cancelButtonText: '再检查一下', type: 'warning' }
    );
  } catch (e) {
    return;
  }

  submitting.value = true;
  try {
    const res = await handleReport(data.value.report.id, {
      result: form.result,
      reason: form.reason.trim(),
      penalties: form.penalties,
      offlineTarget: form.offlineTarget && canOffline.value,
    });
    ElMessage.success(`已办结${res.actions?.length ? '：' + res.actions.join('、') : ''}`);
    emit('changed');
    visible.value = false;
  } catch (e) {
    console.error('提交处理失败', e);
  } finally {
    submitting.value = false;
  }
}
</script>
