<template>
  <div class="flex h-[calc(100vh-160px)] min-h-[560px] flex-col">
    <div class="mb-4 flex items-end justify-between">
      <div>
        <h1 class="page-title">任务审核</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">机审仅做敏感词提示，最终由人工判断是否上架</p>
      </div>
      <div class="flex items-center gap-3 text-[12px] text-ink-400">
        <span v-if="handled > 0" class="rounded-full bg-[#EAF7F2] px-2 py-1 text-[#1F9E7A]">本次已处理 {{ handled }} 条</span>
        待审 <span class="num font-medium text-ink-900">{{ queue.length }}</span> 条
      </div>
    </div>

    <div class="flex min-h-0 flex-1 gap-4">
      <section class="card flex w-[340px] shrink-0 flex-col overflow-hidden">
        <header class="flex h-11 items-center justify-between border-b border-line px-4">
          <span class="text-[13px] font-medium text-ink-900">审核队列</span>
          <span class="text-[11px] text-ink-400">超 60 分钟标红</span>
        </header>

        <div v-if="queueLoading" class="space-y-2 p-3">
          <div v-for="i in 6" :key="i" class="skeleton-bar h-16 rounded-lg" />
        </div>

        <div v-else-if="!queue.length" class="flex flex-1 items-center justify-center">
          <EmptyState title="队列已清空" description="新的待审任务会实时进入队列" emoji="✅" />
        </div>

        <div v-else class="min-h-0 flex-1 overflow-y-auto p-2">
          <button
            v-for="item in queue"
            :key="item.id"
            class="relative mb-1 w-full rounded-lg px-2.5 py-2.5 text-left transition-colors"
            :class="
              activeId === item.id
                ? 'bg-brand-50'
                : item.wait_minutes > 1440
                  ? 'bg-[#FFF5F4] hover:bg-[#FFEEEC]'
                  : 'hover:bg-[#FAFAFA]'
            "
            @click="select(item.id)"
          >
            <span
              v-if="activeId === item.id"
              class="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r bg-brand-500"
            />
            <div class="flex items-center gap-1.5">
              <span class="text-[13px]">{{ categoryEmoji(item.tags) }}</span>
              <span class="min-w-0 flex-1 truncate text-[13px] font-medium text-ink-900">{{ item.title }}</span>
              <MoneyText :value="item.budget" />
            </div>
            <div class="mt-1 flex items-center justify-between text-[11px]">
              <span class="truncate text-ink-400">{{ item.publisher_name }} · {{ item.tags || '未分类' }}</span>
              <span :class="item.overdue ? 'font-medium text-[#C93A2E]' : 'text-ink-400'">
                {{ waitText(item.wait_minutes) }}
              </span>
            </div>
            <div v-if="item.hits && item.hits.length" class="mt-1 flex flex-wrap gap-1">
              <span v-for="hit in item.hits" :key="hit" class="rounded bg-[#FFF3E0] px-1 text-[10px] text-[#B77E00]">
                命中「{{ hit }}」
              </span>
            </div>
          </button>
        </div>
      </section>

      <section class="card flex min-w-0 flex-1 flex-col overflow-hidden">
        <div v-if="!detail" class="flex flex-1 items-center justify-center">
          <EmptyState title="选择左侧任务开始审核" description="重点核对描述、赏金与是否存在违规关键词" emoji="🛡️" />
        </div>

        <template v-else>
          <header class="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
            <div class="flex min-w-0 items-center gap-2">
              <span class="truncate text-[14px] font-semibold text-ink-900">{{ detail.task.title }}</span>
              <span class="shrink-0 text-[11.5px] text-ink-400">#{{ detail.task.id }}</span>
            </div>
            <StatusTag type="review" :status="detail.task.review_status" />
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto p-5">
            <div
              v-if="detail.sensitiveHits.length"
              class="flex items-start gap-2 rounded-xl border border-[#FFE0A3] bg-[#FFF9E8] px-3.5 py-3"
            >
              <ShieldAlert :size="16" class="mt-0.5 shrink-0 text-[#B77E00]" />
              <div>
                <p class="text-[12.5px] font-medium text-[#8A6100]">机审命中敏感词，请重点核查</p>
                <p class="mt-1 flex flex-wrap gap-1.5">
                  <span
                    v-for="hit in detail.sensitiveHits"
                    :key="hit"
                    class="rounded bg-[#FFB800]/20 px-1.5 py-0.5 text-[11.5px] text-[#8A6100]"
                  >
                    {{ hit }}
                  </span>
                </p>
                <p class="mt-1.5 text-[11.5px] text-[#9A7418]">
                  含代考、代写、违禁品等内容的委托一律驳回，并视情况联动处罚发布者。
                </p>
              </div>
            </div>

            <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
              <div class="min-w-0">
                <div class="rounded-xl border border-line p-4">
                  <p class="text-[11.5px] text-ink-400">任务描述</p>
                  <p class="mt-1.5 whitespace-pre-line text-[13px] leading-6 text-ink-700">
                    {{ detail.task.description || '发布者未填写详细描述' }}
                  </p>

                  <div class="mt-4 grid grid-cols-2 gap-2 text-[12px] text-ink-400">
                    <span>分类：<b class="text-ink-900">{{ detail.task.tags || '未分类' }}</b></span>
                    <span>赏金：<b class="num text-ink-900">{{ formatMoney(detail.task.budget) }}</b></span>
                    <span>地点：<b class="text-ink-900">{{ detail.task.location || '未填写' }}</b></span>
                    <span>截止：<b class="num text-ink-900">{{ formatDateTime(detail.task.deadline) }}</b></span>
                  </div>

                  <div v-if="images.length" class="mt-4">
                    <p class="text-[11.5px] text-ink-400">图片附件</p>
                    <div class="mt-2 flex flex-wrap gap-2">
                      <el-image
                        v-for="img in images"
                        :key="img"
                        :src="img"
                        :preview-src-list="images"
                        fit="cover"
                        class="h-24 w-32 rounded-lg border border-line"
                      />
                    </div>
                  </div>
                </div>

                <div class="mt-3 rounded-xl border border-line p-4">
                  <p class="text-[11.5px] text-ink-400">发布者风控信息</p>
                  <div class="mt-2 flex items-center gap-3">
                    <UserCell
                      :name="detail.task.publisher_name"
                      :avatar="detail.task.publisher_avatar"
                      :student-no="detail.task.publisher_no"
                    />
                    <span class="ml-auto rounded-lg px-2 py-1 text-[11.5px]" :class="creditClass">
                      信用分 {{ detail.task.publisher_credit }}
                    </span>
                  </div>
                  <div class="mt-3 grid grid-cols-2 gap-2 text-[11.5px] text-ink-400">
                    <span>历史违规：<b class="text-ink-900">{{ detail.publisherViolations }}</b> 次</span>
                    <span>校区：<b class="text-ink-900">{{ detail.task.publisher_campus || '主校区' }}</b></span>
                    <span>学校：<b class="text-ink-900">{{ detail.task.publisher_school || '未填写' }}</b></span>
                    <span>账号状态：<b class="text-ink-900">{{ detail.task.publisher_credit >= 60 ? '正常' : '风险观察' }}</b></span>
                  </div>
                </div>
              </div>

              <aside class="space-y-2">
                <div class="rounded-xl bg-[#FAFAFA] p-3 text-[11.5px] leading-5 text-ink-400">
                  <p class="font-medium text-ink-600">审核口径</p>
                  <p class="mt-1">· 描述清晰、赏金合理，无联系方式引流</p>
                  <p>· 不含代考、代写、刷课等学术违规</p>
                  <p>· 不含烟草、酒类、违禁品代购</p>
                  <p>· 重复发布需合并或下架</p>
                </div>
                <div class="rounded-xl border border-line p-3 text-[11.5px] text-ink-400">
                  <p class="text-ink-600">任务编号</p>
                  <p class="num mt-1 text-[13px] text-ink-900">#{{ detail.task.id }}</p>
                  <p class="mt-2 text-ink-600">提交时间</p>
                  <p class="num mt-1 text-[12px] text-ink-900">{{ formatDateTime(detail.task.created_at) }}</p>
                </div>
              </aside>
            </div>
          </div>

          <footer class="flex shrink-0 items-center justify-between border-t border-line px-5 py-3">
            <button class="text-[11.5px] text-ink-400 hover:text-brand-500" @click="manualReview">
              拿不准？转人工复审
            </button>
            <div class="flex items-center gap-2">
              <el-button :disabled="!canReview" @click="rejectVisible = true">驳回并退款</el-button>
              <el-button type="primary" :loading="acting" :disabled="!canReview" @click="approve">审核通过</el-button>
            </div>
          </footer>
        </template>
      </section>
    </div>

    <ConfirmModal
      v-model="rejectVisible"
      title="驳回任务"
      description="驳回后任务将下架，托管赏金退回发布者余额，并发送站内通知。"
      :templates="['疑似代考代写', '违禁品代购', '信息不全，请补充后重发', '含站外联系方式引流']"
      reason-label="驳回原因"
      confirm-text="确认驳回"
      :notify="{ title: '任务审核未通过', content: '《任务》未通过审核，原因：{原因}。托管金额已退回余额。' }"
      :loading="acting"
      @confirm="reject"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineOptions, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ShieldAlert } from 'lucide-vue-next';
import EmptyState from '@/components/EmptyState.vue';
import StatusTag from '@/components/StatusTag.vue';
import MoneyText from '@/components/MoneyText.vue';
import UserCell from '@/components/UserCell.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import {
  approveTask,
  getReviewQueue,
  getTask,
  manualReviewTask,
  rejectTask,
  type TaskDetail,
} from '@/api/tasks';
import { formatDateTime, formatMoney, waitText } from '@/utils/format';
import { categoryEmoji } from '@/utils/taskMeta';
import { useAuthStore } from '@/stores/auth';

defineOptions({ name: 'TaskReviewView' });

const route = useRoute();
const auth = useAuthStore();

const queue = ref<any[]>([]);
const queueLoading = ref(true);
const activeId = ref<number | null>(null);
const detail = ref<TaskDetail | null>(null);
const acting = ref(false);
const rejectVisible = ref(false);
const handled = ref(0);

const images = computed(() => String(detail.value?.task?.images || '').split(',').filter(Boolean));
const canReview = computed(() => auth.can('task:review') && Number(detail.value?.task?.review_status) === 0);
const creditClass = computed(() => {
  const score = Number(detail.value?.task?.publisher_credit || 0);
  if (score >= 110) return 'bg-[#EAF7F2] text-[#1F9E7A]';
  if (score >= 90) return 'bg-brand-50 text-brand-600';
  return 'bg-[#FDECEA] text-[#C93A2E]';
});

async function loadQueue(preferId?: number) {
  queueLoading.value = true;
  try {
    const res = await getReviewQueue();
    queue.value = res.list;
    const target = preferId || activeId.value;
    if (!target || !queue.value.some((i) => i.id === target)) {
      activeId.value = queue.value[0]?.id || null;
    } else {
      activeId.value = target;
    }
    if (activeId.value) await loadDetail(activeId.value);
    else detail.value = null;
  } catch (e) {
    console.error('加载审核队列失败', e);
  } finally {
    queueLoading.value = false;
  }
}

async function loadDetail(id: number) {
  try {
    detail.value = await getTask(id);
  } catch (e) {
    console.error('加载任务详情失败', e);
    detail.value = null;
  }
}

async function select(id: number) {
  activeId.value = id;
  await loadDetail(id);
}

async function approve() {
  if (!detail.value || acting.value) return;
  acting.value = true;
  try {
    await approveTask(detail.value.task.id);
    ElMessage.success('审核通过，任务已上架');
    handled.value += 1;
    await loadQueue();
  } catch (e) {
    console.error('审核通过失败', e);
  } finally {
    acting.value = false;
  }
}

async function reject({ reason }: { reason: string }) {
  if (!detail.value) return;
  acting.value = true;
  try {
    await rejectTask(detail.value.task.id, reason);
    ElMessage.success('已驳回并退款');
    handled.value += 1;
    rejectVisible.value = false;
    await loadQueue();
  } catch (e) {
    console.error('驳回任务失败', e);
  } finally {
    acting.value = false;
  }
}

async function manualReview() {
  if (!detail.value) return;
  try {
    await ElMessageBox.confirm('将把该任务保留在队列并标记为人工复审，确认吗？', '转人工复审', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
    });
    await manualReviewTask(detail.value.task.id, '机审存疑，转人工复审');
    ElMessage.success('已标记为人工复审');
  } catch (e) {
    // 取消或接口失败
  }
}

onMounted(async () => {
  await loadQueue();
  const taskId = Number(route.query.taskId);
  if (taskId) {
    activeId.value = taskId;
    await loadDetail(taskId);
  }
});
</script>
