<template>
  <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
    <div class="grid h-24 w-24 place-items-center rounded-3xl bg-brand-50 text-4xl">
      {{ emoji }}
    </div>
    <p class="mt-4 text-[14px] font-medium text-ink-600">{{ title }}</p>
    <p v-if="description" class="mt-1 max-w-[320px] text-[12px] leading-5 text-ink-400">{{ description }}</p>
    <div v-if="$slots.default" class="mt-4">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    emoji?: string;
  }>(),
  { title: '暂无数据', description: '', emoji: '🗂️' }
);
</script>
