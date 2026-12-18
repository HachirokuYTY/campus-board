<template>
  <DrawerShell v-model="visible" :title="`纠纷 #${disputeId || ''}`" :subtitle="data?.dispute?.title || ''" size="760px">
    <div v-if="loading" class="space-y-3">
      <div class="card h-[160px] p-4" />
      <div class="card h-[240px] p-4" />
    </div>

    <template v-else-if="data">
      <div class="card p-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-md bg-[#F3EEFE] px-2 py-[3px] text-[11.5px] font-medium text-[#7048D6]">
            争议焦点：{{ data.dispute.focus || '未填写' }}
          </span>
          <StatusTag type="dispute" :status="data.dispute.status" />
          <span class="ml-auto text-[11px] text-ink-400">发起于 {{ formatDateTime(data.dispute.created_at) }}</span>
        </div>
        <p class="mt-2.5 text-[12.5px] leading-6 text-ink-600">{{ data.dispute.description || '发布者未填写任务描述' }}</p>
        <div class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-ink-400">
          <span>托管赏金 <b class="num text-ink-900">{{ formatMoney(data.dispute.budget) }}</b></span>
          <span>分类 {{ data.dispute.tags || '未分类' }}</span>
          <span v-if="data.order">订单 <span class="num">{{ data.order.order_no }}</span></span>
          <span v-if="data.order">资金 <StatusTag type="order" :status="data.order.status" class="ml-1" /></span>
        </div>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div v-for="side in sides" :key="side.role" class="card p-3.5">
          <div class="flex items-center gap-2">
            <img v-if="side.avatar" :src="assetUrl(side.avatar)" class="h-8 w-8 rounded-full object-cover" alt="" />
            <span v-else class="grid h-8 w-8 place-items-center rounded-full bg-brand-50 text-[12px] text-brand-500">
              {{ side.name.slice(0, 1) }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-[12.5px] font-medium text-ink-900">{{ side.name }}</p>
              <p class="text-[10.5px] text-ink-400">{{ side.role }} · 信用分 {{ side.credit }}</p>
            </div>
          </div>
          <p class="mt-2.5 min-h-[56px] whitespace-pre-line rounded-lg bg-[#FAFAFA] p-2.5 text-[12px] leading-5 text-ink-700">
            {{ side.statement || '未提交陈述' }}
          </p>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <el-image
              v-for="img in side.proof"
              :key="img"
              :src="img"
              :preview-src-list="side.proof"
              fit="cover"
              class="h-16 w-20 rounded-md border border-line"
            />
            <span v-if="!side.proof.length" class="text-[11px] text-ink-300">未上传凭证</span>
          </div>
        </div>
      </div>

      <div v-if="data.dispute.status === 2" class="card mt-3 p-4">
        <p class="text-[13px] font-semibold text-ink-900">判责结果</p>
        <div class="mt-2 grid grid-cols-2 gap-2 text-[12px] text-ink-600">
          <span>结算给接单人：<b class="num text-ink-900">{{ formatMoney(data.dispute.amount_settled) }}</b></span>
          <span>退还发布者：<b class="num text-ink-900">{{ formatMoney(data.dispute.amount_refunded) }}</b></span>
          <span class="col-span-2">判责说明：{{ data.dispute.verdict_reason }}</span>
          <span class="col-span-2 text-[11px] text-ink-400">处理时间：{{ formatDateTime(data.dispute.handled_at) }}</span>
        </div>
      </div>

      <div v-else class="card mt-3 p-4">
        <p class="text-[13px] font-semibold text-ink-900">判责与资金处理</p>

        <div class="mt-3">
          <p class="mb-1.5 text-[12px] text-ink-400">责任方</p>
          <el-radio-group v-model="form.liable">
            <el-radio-button value="publisher">发布者</el-radio-button>
            <el-radio-button value="receiver">接单人</el-radio-button>
            <el-radio-button value="both">双方均有责</el-radio-button>
            <el-radio-button value="none">双方无责</el-radio-button>
          </el-radio-group>
        </div>

        <div class="mt-3">
          <p class="mb-1.5 text-[12px] text-ink-400">资金处理</p>
          <el-radio-group v-model="form.fundMode">
            <el-radio-button value="settle">全额结算给接单人</el-radio-button>
            <el-radio-button value="refund">全额退还发布者</el-radio-button>
            <el-radio-button value="partial">按比例赔付</el-radio-button>
          </el-radio-group>

          <div v-if="form.fundMode === 'partial'" class="mt-3 rounded-lg bg-[#FAFAFA] p-3">
            <div class="flex items-center gap-3">
              <span class="text-[11.5px] text-ink-400">接单人比例</span>
              <el-slider v-model="form.ratio" :min="0" :max="100" :step="5" class="flex-1" />
              <span class="num w-10 text-right text-[12px] text-ink-900">{{ form.ratio }}%</span>
            </div>
            <div class="mt-1 flex justify-between text-[11.5px] text-ink-400">
              <span>接单人得 <b class="num text-[#1F9E7A]">{{ formatMoney(settleAmount) }}</b></span>
              <span>发布者退 <b class="num text-brand-500">{{ formatMoney(refundAmount) }}</b></span>
            </div>
          </div>
        </div>

        <div class="mt-3">
          <p class="mb-1.5 text-[12px] text-ink-400">处罚联动（作用于责任方）</p>
          <el-checkbox-group v-model="form.penalties">
            <el-checkbox value="warn">发送警告通知</el-checkbox>
            <el-checkbox value="credit">扣 10 信用分</el-checkbox>
            <el-checkbox value="ban">封禁 7 天</el-checkbox>
          </el-checkbox-group>
        </div>

        <div class="mt-3">
          <p class="mb-1.5 text-[12px] text-ink-400">判责说明（必填，双方可见）</p>
          <div class="mb-2 flex flex-wrap gap-1.5">
            <button
              v-for="tpl in templates"
              :key="tpl"
              type="button"
              class="rounded-full border px-2.5 py-1 text-[11.5px] transition-colors"
              :class="
                form.reason === tpl
                  ? 'border-brand-300 bg-brand-50 text-brand-600'
                  : 'border-line text-ink-600 hover:border-brand-200 hover:text-brand-500'
              "
              @click="form.reason = tpl"
            >
              {{ tpl }}
            </button>
          </div>
          <el-input
            v-model="form.reason"
            type="textarea"
            :rows="3"
            maxlength="300"
            show-word-limit
            placeholder="说明判定依据，例如：接单人已提交完整服务凭证，发布者未在约定时间验收"
          />
        </div>
      </div>

      <div v-if="data.chat.length" class="card mt-3 p-4">
        <p class="text-[13px] font-semibold text-ink-900">沟通记录（只读）</p>
        <div class="mt-2 max-h-[200px] space-y-1.5 overflow-y-auto">
          <p v-for="msg in data.chat" :key="msg.id" class="text-[12px] leading-5 text-ink-600">
            <span class="text-ink-400">{{ msg.from_user === data.dispute.publisher_id ? '发布者' : '接单人' }}：</span>
            {{ msg.content }}
          </p>
        </div>
      </div>
    </template>

    <template #footer>
      <el-button @click="visible = false">{{ data?.dispute?.status === 2 ? '关闭' : '稍后处理' }}</el-button>
      <el-button
        v-if="data && data.dispute.status !== 2"
        type="primary"
        :loading="submitting"
        :disabled="!canVerdict"
        @click="submit"
      >
        提交判责
      </el-button>
    </template>
  </DrawerShell>

  <el-dialog v-model="previewVisible" title="判责已提交 · 通知预览" width="520px">
    <p class="mb-3 rounded-lg bg-[#EAF7F2] px-3 py-2 text-[12px] text-[#1F9E7A]">
      已结算 {{ formatMoney(result?.settleAmount || 0) }}，已退款 {{ formatMoney(result?.refundAmount || 0) }}，双方已收到站内通知。
    </p>
    <div v-for="note in result?.notifications || []" :key="note.to" class="mb-2 rounded-xl border border-line p-3">
      <p class="text-[12px] font-medium text-ink-900">收件人 ID：{{ note.to }}</p>
      <p class="mt-1 text-[12px] text-ink-600">{{ note.title }}</p>
      <p class="mt-1 text-[11.5px] leading-5 text-ink-400">{{ note.content }}</p>
    </div>
    <template #footer>
      <el-button type="primary" @click="finish">完成</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import DrawerShell from '@/components/DrawerShell.vue';
import StatusTag from '@/components/StatusTag.vue';
import { getDispute, submitVerdict, type VerdictPayload } from '@/api/disputes';
import { assetUrl, formatDateTime, formatMoney } from '@/utils/format';
import { useAuthStore } from '@/stores/auth';

const props = defineProps<{ disputeId: number | null }>();
const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{ (e: 'done'): void }>();

const auth = useAuthStore();
const data = ref<any>(null);
const loading = ref(false);
const submitting = ref(false);
const previewVisible = ref(false);
const result = ref<{ settleAmount: number; refundAmount: number; notifications: any[] } | null>(null);

const form = reactive<{ liable: VerdictPayload['liable']; fundMode: VerdictPayload['fundMode']; ratio: number; penalties: string[]; reason: string }>({
  liable: 'publisher',
  fundMode: 'refund',
  ratio: 50,
  penalties: [],
  reason: '',
});

const templates = [
  '接单人未按约定完成服务，全额退还发布者',
  '接单人已提供服务凭证，全额结算',
  '双方沟通存在误解，按比例分摊损失',
  '证据不足，双方均无责，原路退回',
];

const canVerdict = computed(() => auth.can('dispute:verdict'));

const budget = computed(() => Number(data.value?.dispute?.budget) || 0);
const settleAmount = computed(() => {
  if (form.fundMode === 'settle') return budget.value;
  if (form.fundMode === 'refund') return 0;
  return Number(((budget.value * form.ratio) / 100).toFixed(2));
});
const refundAmount = computed(() => Number((budget.value - settleAmount.value).toFixed(2)));

const sides = computed(() => {
  const d = data.value;
  if (!d) return [];
  return [
    {
      role: '发布者',
      name: d.dispute.publisher_name,
      avatar: d.dispute.publisher_avatar,
      credit: d.dispute.publisher_credit,
      statement: d.dispute.publisher_statement,
      proof: d.publisherProof,
    },
    {
      role: '接单人',
      name: d.dispute.receiver_name,
      avatar: d.dispute.receiver_avatar,
      credit: d.dispute.receiver_credit,
      statement: d.dispute.receiver_statement,
      proof: d.receiverProof,
    },
  ];
});

async function load() {
  if (!props.disputeId) return;
  loading.value = true;
  try {
    data.value = await getDispute(props.disputeId);
    form.liable = 'publisher';
    form.fundMode = 'refund';
    form.ratio = 50;
    form.penalties = [];
    form.reason = '';
  } catch (e) {
    console.error('加载纠纷详情失败', e);
    data.value = null;
  } finally {
    loading.value = false;
  }
}

watch(visible, (value) => {
  if (value) load();
});

async function submit() {
  if (!data.value) return;
  if (!form.reason.trim()) return ElMessage.warning('请填写判责说明');
  submitting.value = true;
  try {
    result.value = await submitVerdict(data.value.dispute.id, {
      liable: form.liable,
      fundMode: form.fundMode,
      ratio: form.ratio / 100,
      penalties: form.penalties as VerdictPayload['penalties'],
      reason: form.reason.trim(),
    });
    previewVisible.value = true;
    emit('done');
  } catch (e) {
    console.error('提交判责失败', e);
  } finally {
    submitting.value = false;
  }
}

function finish() {
  previewVisible.value = false;
  visible.value = false;
}
</script>
