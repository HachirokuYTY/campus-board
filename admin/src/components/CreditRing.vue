<template>
  <div class="relative inline-grid place-items-center" :style="{ width: `${size}px`, height: `${size}px` }">
    <svg :width="size" :height="size" class="-rotate-90">
      <circle :cx="size / 2" :cy="size / 2" :r="radius" fill="none" stroke="#F2F3F5" :stroke-width="stroke" />
      <circle
        :cx="size / 2"
        :cy="size / 2"
        :r="radius"
        fill="none"
        :stroke="color"
        :stroke-width="stroke"
        stroke-linecap="round"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="offset"
        class="transition-[stroke-dashoffset] duration-500"
      />
    </svg>
    <div class="absolute text-center leading-none">
      <p class="num text-[18px] font-semibold" :style="{ color }">{{ value }}</p>
      <p class="mt-1 text-[10px] text-ink-400">信用分</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ value?: number; size?: number; max?: number; stroke?: number }>(), {
  value: 100,
  size: 96,
  max: 150,
  stroke: 7,
});

const radius = computed(() => (props.size - props.stroke) / 2);
const circumference = computed(() => 2 * Math.PI * radius.value);
const offset = computed(() => {
  const ratio = Math.min(1, Math.max(0, props.value / props.max));
  return circumference.value * (1 - ratio);
});
const color = computed(() => {
  if (props.value >= 110) return '#3ECFA0';
  if (props.value >= 90) return '#FF7A45';
  if (props.value >= 70) return '#FFB800';
  return '#F5483B';
});
</script>
