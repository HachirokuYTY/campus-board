<template>
  <div class="flex items-center gap-2.5">
    <img
      v-if="avatarSrc"
      :src="avatarSrc"
      alt=""
      class="h-8 w-8 shrink-0 rounded-full border border-[#F0F1F3] object-cover"
    />
    <span
      v-else
      class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-[12px] font-medium text-brand-500"
    >
      {{ (name || '用').slice(0, 1) }}
    </span>
    <div class="min-w-0 leading-tight">
      <p class="truncate text-[13px] font-medium text-ink-900">{{ name || '未命名用户' }}</p>
      <p class="mt-0.5 truncate text-[11.5px] text-ink-400">{{ sub }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { assetUrl } from '@/utils/format';

const props = defineProps<{
  name?: string | null;
  avatar?: string | null;
  studentNo?: string | null;
  sub?: string;
}>();

const avatarSrc = computed(() => assetUrl(props.avatar));
const sub = computed(() => props.sub ?? (props.studentNo ? `学号 ${props.studentNo}` : '未填写学号'));
</script>
