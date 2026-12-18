<template>
  <el-dialog
    v-model="visible"
    :title="title"
    width="480px"
    :close-on-click-modal="false"
    append-to-body
    @closed="reset"
  >
    <div class="space-y-3.5">
      <p v-if="description" class="rounded-lg bg-[#FAFAFA] px-3 py-2.5 text-[12.5px] leading-5 text-ink-600">
        {{ description }}
      </p>

      <div v-if="withDays">
        <label class="mb-1.5 block text-[12px] text-ink-600">封禁时长</label>
        <el-radio-group v-model="days">
          <el-radio-button v-for="d in [3, 7, 15, 30]" :key="d" :value="d">{{ d }} 天</el-radio-button>
        </el-radio-group>
      </div>

      <div v-if="withCredit">
        <label class="mb-1.5 block text-[12px] text-ink-600">分值变更（负数扣分，范围 0–150）</label>
        <div class="flex items-center gap-2">
          <el-input-number v-model="delta" :min="-50" :max="50" :step="5" controls-position="right" class="!w-[140px]" />
          <span
            class="rounded-md px-2 py-1 text-[12px]"
            :class="delta < 0 ? 'bg-[#FDECEA] text-[#C93A2E]' : delta > 0 ? 'bg-[#EAF7F2] text-[#1F9E7A]' : 'bg-[#F2F3F5] text-ink-400'"
          >
            {{ delta > 0 ? `+${delta}` : delta }} 分
          </span>
        </div>
      </div>

      <div v-if="templates.length">
        <label class="mb-1.5 block text-[12px] text-ink-600">{{ reasonLabel }}</label>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="tpl in templates"
            :key="tpl"
            type="button"
            class="rounded-full border px-2.5 py-1 text-[12px] transition-colors"
            :class="
              reason === tpl
                ? 'border-brand-300 bg-brand-50 text-brand-600'
                : 'border-line text-ink-600 hover:border-brand-200 hover:text-brand-500'
            "
            @click="reason = tpl"
          >
            {{ tpl }}
          </button>
        </div>
      </div>

      <el-input
        v-model="reason"
        type="textarea"
        :rows="3"
        maxlength="200"
        show-word-limit
        :placeholder="`请填写${reasonLabel}（必填，将记入操作日志）`"
      />

      <div v-if="notifyPreview">
        <p class="mb-1.5 text-[12px] text-ink-600">将发送给用户的通知（预览）</p>
        <div class="rounded-xl border border-brand-100 bg-brand-50/60 p-3">
          <p class="text-[12.5px] font-medium text-brand-600">{{ notifyPreview.title }}</p>
          <p class="mt-1 whitespace-pre-line text-[12px] leading-5 text-ink-600">{{ notifyPreview.content }}</p>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :disabled="!reason.trim()" :loading="loading" @click="submit">
        {{ confirmText }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    templates?: string[];
    reasonLabel?: string;
    confirmText?: string;
    withDays?: boolean;
    withCredit?: boolean;
    loading?: boolean;
    notify?: { title: string; content: string } | null;
  }>(),
  {
    templates: () => [],
    reasonLabel: '操作原因',
    confirmText: '确认提交',
    withDays: false,
    withCredit: false,
    loading: false,
    notify: null,
  }
);

const emit = defineEmits<{
  (e: 'confirm', payload: { reason: string; days: number; delta: number }): void;
}>();

const visible = defineModel<boolean>({ default: false });
const reason = ref('');
const days = ref(7);
const delta = ref(-5);

const reasonText = computed(() => reason.value.trim());

const notifyPreview = computed(() => {
  if (!props.notify) return null;
  return {
    title: props.notify.title,
    content: props.notify.content
      .replace(/\{原因\}/g, reasonText.value || '（待填写原因）')
      .replace(/\{时长\}/g, String(days.value))
      .replace(/\{分值\}/g, String(delta.value)),
  };
});

function reset() {
  reason.value = '';
  days.value = 7;
  delta.value = -5;
}

function submit() {
  if (!reasonText.value) return ElMessage.warning(`请填写${props.reasonLabel}`);
  emit('confirm', { reason: reasonText.value, days: days.value, delta: delta.value });
}
</script>
