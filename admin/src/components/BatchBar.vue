<template>
  <div class="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-brand-100 bg-brand-50/70 px-4 py-2.5">
    <p class="text-[13px] text-brand-600">
      已选择 <span class="num font-semibold">{{ count }}</span> 项
      <button class="ml-2 text-[12px] text-ink-400 underline-offset-2 hover:text-ink-600 hover:underline" @click="emit('clear')">
        清空
      </button>
    </p>
    <div class="ml-auto flex items-center gap-2">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ count: number }>();
const emit = defineEmits<{ (e: 'clear'): void }>();
</script>
