<template>
  <span class="num whitespace-nowrap tabular-nums" :class="strong ? 'font-semibold text-ink-900' : 'text-ink-700'">
    {{ formatted }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  value?: number | string | null;
  prefix?: boolean;
  strong?: boolean;
  currency?: boolean;
}>();

const formatted = computed(() => {
  const n = Number(props.value);
  const safe = Number.isFinite(n) ? n : 0;
  const text = safe.toFixed(2);
  return props.currency ? '¥' + text : props.prefix === false ? text : text + ' 积分';
});
</script>
