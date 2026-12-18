<template>
  <DrawerShell v-model="visible" :title="detail?.task?.title || '任务详情'" :subtitle="subtitle" size="600px">
    <div v-if="loading" class="space-y-3">
      <div class="card h-[120px] p-4" />
      <div class="card h-[200px] p-4" />
    </div>

    <template v-else-if="detail">
      <div class="card p-4">
        <div class="flex flex-wrap items-center gap-2">
          <StatusTag type="task" :status="hasDispute ? 6 : detail.task.status" />
          <StatusTag type="review" :status="detail.task.review_status" />
          <span class="rounded-md bg-[#FAFAFA] px-2 py-0.5 text-[11px] text-ink-400">
            {{ categoryEmoji(detail.task.tags) }} {{ detail.task.tags || '未分类' }}
          </span>
          <span class="ml-auto text-[11.5px] text-ink-400">#{{ detail.task.id }}</span>
        </div>
        <p class="mt-3 text-[13px] leading-6 text-ink-700">{{ detail.task.description }}</p>
        <div v-if="images.length" class="mt-3 flex flex-wrap gap-2">
          <el-image
            v-for="img in images"
            :key="img"
            :src="img"
            :preview-src-list="images"
            fit="cover"
            class="h-20 w-28 rounded-lg border border-line"
          />
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2 text-[12px] text-ink-400">
          <span>赏金：<b class="num text-ink-900">{{ formatMoney(detail.task.budget) }}</b></span>
          <span>截止：{{ formatDateTime(detail.task.deadline) }}</span>
          <span>地点：{{ detail.task.location || '未填写' }}</span>
          <span>发布：{{ formatDateTime(detail.task.created_at) }}</span>
        </div>
      </div>

      <div class="card mt-3 p-4">
        <p class="text-[13px] font-semibold text-ink-900">状态时间线</p>
        <ol class="mt-3 space-y-3">
          <li v-for="(step, index) in timeline" :key="step.label" class="relative flex gap-3 pl-1">
            <span
              v-if="index < timeline.length - 1"
              class="absolute left-[7px] top-3.5 h-full w-px"
              :class="step.done ? 'bg-brand-200' : 'bg-line'"
            />
            <span
              class="relative mt-1 h-2.5 w-2.5 shrink-0 rounded-full border-2"
              :class="step.done ? 'border-brand-500 bg-brand-500' : 'border-[#D9DBE0] bg-white'"
            />
            <div class="flex min-w-0 flex-1 items-baseline justify-between gap-2 pb-1">
              <span class="text-[12.5px]" :class="step.done ? 'text-ink-900' : 'text-ink-300'">{{ step.label }}</span>
              <span class="num text-[11px] text-ink-400">{{ step.time ? formatDateTime(step.time) : '—' }}</span>
            </div>
          </li>
        </ol>
      </div>

      <div class="mt-3 grid grid-cols-2 gap-3">
        <div class="card p-3">
          <p class="text-[11.5px] text-ink-400">发布者</p>
          <div class="mt-2 flex items-center gap-2">
            <UserCell
              :name="detail.task.publisher_name"
              :avatar="detail.task.publisher_avatar"
              :student-no="detail.task.publisher_no"
            />
          </div>
          <p class="mt-2 text-[11.5px] text-ink-400">信用分 <b class="text-ink-900">{{ detail.task.publisher_credit }}</b> · 违规 {{ detail.publisherViolations }} 次</p>
        </div>
        <div class="card p-3">
          <p class="text-[11.5px] text-ink-400">接单人</p>
          <div v-if="detail.task.receiver_id" class="mt-2 flex items-center gap-2">
            <UserCell
              :name="detail.task.receiver_name"
              :avatar="detail.task.receiver_avatar"
              :student-no="detail.task.receiver_no"
            />
          </div>
          <p v-else class="mt-3 text-[12px] text-ink-300">还没有人接单</p>
          <p v-if="detail.task.receiver_id" class="mt-2 text-[11.5px] text-ink-400">信用分 <b class="text-ink-900">{{ detail.task.receiver_credit }}</b></p>
        </div>
      </div>

      <div class="card mt-3 p-4">
        <div class="flex items-center justify-between">
          <p class="text-[13px] font-semibold text-ink-900">托管资金</p>
          <StatusTag v-if="detail.order" type="order" :status="detail.order.status" />
        </div>
        <div v-if="detail.order" class="mt-2 grid grid-cols-2 gap-2 text-[12px] text-ink-400">
          <span>订单号：<span class="num text-ink-900">{{ detail.order.order_no }}</span></span>
          <span>金额：<MoneyText :value="detail.order.amount" strong /></span>
          <span>托管时间：{{ formatDateTime(detail.order.paid_at) }}</span>
          <span>结算时间：{{ formatDateTime(detail.order.settled_at) }}</span>
        </div>
        <p v-else class="mt-2 text-[12px] text-ink-300">该任务暂无托管订单</p>
      </div>

      <div class="card mt-3 p-4">
        <div class="flex items-center justify-between">
          <p class="text-[13px] font-semibold text-ink-900">聊天记录</p>
          <span class="text-[11px] text-ink-400">只读 · 共 {{ detail.chat.length }} 条</span>
        </div>
        <div v-if="!detail.chat.length" class="py-4 text-center text-[12px] text-ink-300">双方还没有沟通记录</div>
        <div v-else class="mt-3 max-h-[260px] space-y-2 overflow-y-auto pr-1">
          <div
            v-for="msg in detail.chat"
            :key="msg.id"
            class="flex"
            :class="msg.from_user === detail.task.publisher_id ? 'justify-start' : 'justify-end'"
          >
            <div class="max-w-[78%]">
              <p class="mb-0.5 text-[10.5px] text-ink-300" :class="msg.from_user === detail.task.publisher_id ? '' : 'text-right'">
                {{ msg.from_user === detail.task.publisher_id ? detail.task.publisher_name : detail.task.receiver_name }}
                · {{ formatDateTime(msg.created_at).slice(11) }}
              </p>
              <p
                class="rounded-xl px-3 py-2 text-[12.5px] leading-5"
                :class="
                  msg.from_user === detail.task.publisher_id
                    ? 'bg-[#FAFAFA] text-ink-700'
                    : 'bg-brand-50 text-ink-900'
                "
              >
                {{ msg.content }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div v-if="detail.disputes.length" class="card mt-3 p-4">
        <p class="text-[13px] font-semibold text-ink-900">关联纠纷</p>
        <button
          v-for="item in detail.disputes"
          :key="item.id"
          class="mt-2 flex w-full items-center justify-between rounded-lg border border-line px-3 py-2.5 text-left transition-colors hover:border-brand-200 hover:bg-brand-50/40"
          @click="goArbitration(item.id)"
        >
          <span>
            <span class="block text-[12.5px] text-ink-900">#{{ item.id }} · {{ item.focus || '未填写争议焦点' }}</span>
            <span class="mt-0.5 block text-[11px] text-ink-400">{{ formatDateTime(item.created_at) }}</span>
          </span>
          <span class="flex items-center gap-2">
            <StatusTag type="dispute" :status="item.status" />
            <ChevronRight :size="14" class="text-ink-300" />
          </span>
        </button>
      </div>
    </template>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button v-if="detail" type="primary" plain @click="goUser">查看发布者</el-button>
    </template>
  </DrawerShell>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ChevronRight } from 'lucide-vue-next';
import DrawerShell from '@/components/DrawerShell.vue';
import StatusTag from '@/components/StatusTag.vue';
import MoneyText from '@/components/MoneyText.vue';
import UserCell from '@/components/UserCell.vue';
import { getTask, type TaskDetail } from '@/api/tasks';
import { formatDateTime, formatMoney } from '@/utils/format';
import { categoryEmoji } from '@/utils/taskMeta';

const props = defineProps<{ taskId: number | null }>();
const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{ (e: 'changed'): void }>();
const router = useRouter();

const detail = ref<TaskDetail | null>(null);
const loading = ref(false);

const subtitle = computed(() =>
  detail.value ? `#${detail.value.task.id} · 发布于 ${formatDateTime(detail.value.task.created_at)}` : ''
);
const images = computed(() => String(detail.value?.task?.images || '').split(',').filter(Boolean));
const hasDispute = computed(() => (detail.value?.disputes || []).some((d) => Number(d.status) < 2));

const timeline = computed(() => {
  const d = detail.value;
  if (!d) return [];
  const t = d.task;
  return [
    { label: '任务发布', time: t.created_at, done: true },
    { label: '审核通过', time: t.reviewed_at, done: Number(t.review_status) === 1 },
    { label: '接单人接单', time: t.receiver_id ? t.updated_at : null, done: Boolean(t.receiver_id) },
    { label: '任务完成', time: t.finished_at, done: Number(t.status) === 4 },
    { label: '赏金结算', time: d.order?.settled_at, done: d.order ? Number(d.order.status) !== 0 : false },
  ];
});

async function load() {
  if (!props.taskId) return;
  loading.value = true;
  try {
    detail.value = await getTask(props.taskId);
  } catch (e) {
    console.error('加载任务详情失败', e);
  } finally {
    loading.value = false;
  }
}

watch(visible, (value) => {
  if (value) load();
});

watch(
  () => props.taskId,
  () => {
    if (visible.value) load();
  }
);

function goArbitration(disputeId: number) {
  visible.value = false;
  router.push({ path: '/task/arbitration', query: { disputeId: String(disputeId) } });
}

function goUser() {
  if (!detail.value) return;
  visible.value = false;
  router.push({ path: '/user', query: { userId: String(detail.value.task.publisher_id) } });
}
</script>
