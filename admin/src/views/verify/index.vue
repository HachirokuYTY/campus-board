<template>
  <div class="flex h-[calc(100vh-160px)] min-h-[560px] flex-col">
    <div class="mb-4 flex items-end justify-between">
      <div>
        <h1 class="page-title">认证审核</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">核对学生证与学籍信息，快捷键 A 通过 / D 驳回</p>
      </div>
      <div class="flex items-center gap-3 text-[12px] text-ink-400">
        <span v-if="approvedToday > 0" class="rounded-full bg-[#EAF7F2] px-2 py-1 text-[#1F9E7A]">
          本次已处理 {{ approvedToday }} 条
        </span>
        待审 <span class="num font-medium text-ink-900">{{ queue.length }}</span> 条
      </div>
    </div>

    <div class="flex min-h-0 flex-1 gap-4">
      <section class="card flex w-[340px] shrink-0 flex-col overflow-hidden">
        <header class="flex h-11 items-center justify-between border-b border-line px-4">
          <span class="text-[13px] font-medium text-ink-900">待审队列</span>
          <span class="text-[11px] text-ink-400">按提交时间排序</span>
        </header>

        <div v-if="queueLoading" class="space-y-2 p-3">
          <div v-for="i in 6" :key="i" class="skeleton-bar h-16 rounded-lg" />
        </div>

        <div v-else-if="!queue.length" class="flex flex-1 items-center justify-center">
          <EmptyState title="今日待审已清空" description="新的认证申请会实时出现在这里" emoji="🎉" />
        </div>

        <div v-else class="min-h-0 flex-1 overflow-y-auto p-2">
          <button
            v-for="item in queue"
            :key="item.id"
            class="relative mb-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors"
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
            <img v-if="item.avatar" :src="assetUrl(item.avatar)" class="h-10 w-10 shrink-0 rounded-full object-cover" alt="" />
            <span v-else class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[13px] text-brand-500">
              {{ (item.nickname || '用').slice(0, 1) }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-[13px] font-medium text-ink-900">{{ item.nickname || '未命名' }}</span>
              <span class="mt-0.5 block truncate text-[11px] text-ink-400">
                {{ item.real_name }} · {{ item.department || '未填院系' }}
              </span>
            </span>
            <span class="shrink-0 text-right">
              <span class="block text-[11px]" :class="item.overdue ? 'font-medium text-[#C93A2E]' : 'text-ink-400'">
                {{ waitText(item.wait_minutes) }}
              </span>
              <span class="mt-0.5 block text-[10px] text-ink-300">{{ formatDateTime(item.submitted_at).slice(5) }}</span>
            </span>
          </button>
        </div>
      </section>

      <section class="card flex min-w-0 flex-1 flex-col overflow-hidden">
        <div v-if="!detail" class="flex flex-1 items-center justify-center">
          <EmptyState title="选择左侧申请开始审核" description="核对姓名、学号与学生证照片是否一致" emoji="🔍" />
        </div>

        <template v-else>
          <header class="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
            <div class="flex items-center gap-2.5">
              <span class="text-[14px] font-semibold text-ink-900">{{ detail.real_name }}</span>
              <span class="text-[12px] text-ink-400">{{ detail.student_no }}</span>
              <span
                v-if="detail.wait_minutes > 1440"
                class="rounded bg-[#FDECEA] px-1.5 py-0.5 text-[10.5px] text-[#C93A2E]"
              >
                已等待 {{ waitText(detail.wait_minutes) }}
              </span>
            </div>
            <div class="flex items-center gap-1">
              <button class="btn-icon" title="缩小" @click="zoom = Math.max(0.6, Number((zoom - 0.1).toFixed(2)))">
                <ZoomOut :size="15" />
              </button>
              <input v-model.number="zoom" type="range" min="0.6" max="2" step="0.1" class="h-1 w-24 accent-[#FF7A45]" />
              <button class="btn-icon" title="放大" @click="zoom = Math.min(2, Number((zoom + 0.1).toFixed(2)))">
                <ZoomIn :size="15" />
              </button>
              <span class="w-9 text-center text-[11px] text-ink-400 num">{{ Math.round(zoom * 100) }}%</span>
            </div>
          </header>

          <div class="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div class="flex min-h-0 flex-col bg-[#FAFAFA] p-4">
              <div class="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-line bg-white">
                <img
                  v-if="detail.images.length"
                  :src="detail.images[activeImage]"
                  alt="认证材料"
                  class="max-h-full max-w-full object-contain transition-transform duration-200"
                  :style="{ transform: `scale(${zoom})` }"
                />
                <p v-else class="text-[12px] text-ink-400">该申请未上传材料图片</p>
                <span class="absolute bottom-3 right-3 rounded-md bg-black/45 px-2 py-1 text-[11px] text-white">
                  {{ activeImage + 1 }} / {{ detail.images.length || 0 }}
                </span>
              </div>
              <div class="mt-3 flex gap-2">
                <button
                  v-for="(img, index) in detail.images"
                  :key="img"
                  class="h-14 w-20 overflow-hidden rounded-lg border-2 transition-colors"
                  :class="activeImage === index ? 'border-brand-400' : 'border-transparent hover:border-brand-200'"
                  @click="activeImage = index"
                >
                  <img :src="img" alt="" class="h-full w-full object-cover" />
                </button>
              </div>
            </div>

            <aside class="min-h-0 overflow-y-auto border-t border-line p-4 lg:border-l lg:border-t-0">
              <p class="text-[12px] font-medium text-ink-600">关键信息对照</p>
              <div class="mt-2 space-y-1.5">
                <div
                  v-for="item in detail.compare"
                  :key="item.label"
                  class="rounded-lg border px-2.5 py-2"
                  :class="item.same ? 'border-line' : 'border-[#FFE0A3] bg-[#FFF9E8]'"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-[11.5px] text-ink-400">{{ item.label }}</span>
                    <span class="text-[10.5px]" :class="item.same ? 'text-[#1F9E7A]' : 'text-[#B77E00]'">
                      {{ item.same ? '一致' : '不一致' }}
                    </span>
                  </div>
                  <p class="mt-1 text-[12.5px] text-ink-900">{{ item.apply || '未填写' }}</p>
                  <p class="mt-0.5 text-[11px] text-ink-400">账号信息：{{ item.current || '未填写' }}</p>
                </div>
              </div>

              <div class="mt-4 rounded-lg bg-[#FAFAFA] p-3 text-[11.5px] leading-5 text-ink-400">
                <p class="font-medium text-ink-600">审核要点</p>
                <p class="mt-1">· 姓名与学号清晰可辨，无遮挡与涂抹</p>
                <p>· 学生证照片与账号院系、校区一致</p>
                <p>· 图片非截图、非网络素材</p>
              </div>

              <div class="mt-4 flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-2 text-[11px] text-brand-600">
                <Keyboard :size="13" />
                快捷键：A 通过 · D 驳回
              </div>
            </aside>
          </div>

          <footer class="flex shrink-0 items-center justify-between border-t border-line px-5 py-3">
            <span class="text-[11.5px] text-ink-400">通过后将同步更新用户实名信息并发放「已认证」标识</span>
            <div class="flex items-center gap-2">
              <el-button :disabled="!canReview" @click="rejectVisible = true">驳回（D）</el-button>
              <el-button type="primary" :loading="acting" :disabled="!canReview" @click="approve">通过（A）</el-button>
            </div>
          </footer>
        </template>
      </section>
    </div>

    <ConfirmModal
      v-model="rejectVisible"
      title="驳回认证申请"
      description="驳回原因会通过站内通知发送给用户，请选择最贴近的原因模板。"
      :templates="['照片不清晰，请重新拍摄', '填写信息与学籍不一致', '非在校生 / 材料无效', '学生证已过期']"
      reason-label="驳回原因"
      confirm-text="确认驳回"
      :loading="acting"
      @confirm="reject"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineOptions, onMounted, onUnmounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Keyboard, ZoomIn, ZoomOut } from 'lucide-vue-next';
import EmptyState from '@/components/EmptyState.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import { approveVerify, getVerifyDetail, getVerifyQueue, rejectVerify, type VerifyDetail, type VerifyItem } from '@/api/verify';
import { assetUrl, formatDateTime, waitText } from '@/utils/format';
import { useAuthStore } from '@/stores/auth';

defineOptions({ name: 'VerifyDeskView' });

const auth = useAuthStore();
const queue = ref<VerifyItem[]>([]);
const queueLoading = ref(true);
const activeId = ref<number | null>(null);
const detail = ref<VerifyDetail | null>(null);
const activeImage = ref(0);
const zoom = ref(1);
const acting = ref(false);
const rejectVisible = ref(false);
const approvedToday = ref(0);

const canReview = computed(() => auth.can('verify:review') && detail.value?.status === 0);

async function loadQueue(selectFirst = false) {
  queueLoading.value = true;
  try {
    const res = await getVerifyQueue();
    queue.value = res.list;
    if (selectFirst || !activeId.value || !queue.value.some((i) => i.id === activeId.value)) {
      activeId.value = queue.value[0]?.id || null;
      if (activeId.value) await loadDetail(activeId.value);
      else detail.value = null;
    }
  } catch (e) {
    console.error('加载认证队列失败', e);
  } finally {
    queueLoading.value = false;
  }
}

async function loadDetail(id: number) {
  activeImage.value = 0;
  zoom.value = 1;
  try {
    detail.value = await getVerifyDetail(id);
  } catch (e) {
    console.error('加载认证详情失败', e);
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
    await approveVerify(detail.value.id);
    ElMessage.success(`已通过 ${detail.value.real_name} 的认证`);
    approvedToday.value += 1;
    await loadQueue();
  } catch (e) {
    console.error('通过认证失败', e);
  } finally {
    acting.value = false;
  }
}

async function reject({ reason }: { reason: string }) {
  if (!detail.value) return;
  acting.value = true;
  try {
    await rejectVerify(detail.value.id, reason);
    ElMessage.success('已驳回并通知用户');
    approvedToday.value += 1;
    rejectVisible.value = false;
    await loadQueue();
  } catch (e) {
    console.error('驳回认证失败', e);
  } finally {
    acting.value = false;
  }
}

function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable) return;
  if (rejectVisible.value) return;
  const key = event.key.toLowerCase();
  if (key === 'a') {
    event.preventDefault();
    approve();
  } else if (key === 'd') {
    event.preventDefault();
    if (canReview.value) rejectVisible.value = true;
  }
}

onMounted(() => {
  loadQueue(true);
  window.addEventListener('keydown', onKeydown);
});

onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>
