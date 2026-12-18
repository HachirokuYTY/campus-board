<template>
  <svg :viewBox="`0 0 ${width} ${height}`" :width="width" :height="height" preserveAspectRatio="none" class="block">
    <defs>
      <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FF7A45" stop-opacity="0.26" />
        <stop offset="100%" stop-color="#FF7A45" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path :d="areaPath" :fill="`url(#${gradId})`" />
    <path :d="linePath" fill="none" stroke="#FF7A45" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ data?: number[]; width?: number; height?: number }>(), {
  data: () => [],
  width: 180,
  height: 42,
});

const gradId = `spark-${Math.random().toString(36).slice(2, 8)}`;

const points = computed(() => {
  const list = props.data.length ? props.data : [0, 0, 0, 0];
  const max = Math.max(...list, 1);
  const min = Math.min(...list);
  const span = Math.max(max - min, 1);
  const stepX = props.width / Math.max(list.length - 1, 1);
  return list.map((v, i) => {
    const x = i * stepX;
    const y = props.height - 4 - ((v - min) / span) * (props.height - 10);
    return [Number(x.toFixed(2)), Number(y.toFixed(2))];
  });
});

const linePath = computed(() =>
  points.value.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ')
);

const areaPath = computed(() => {
  if (!points.value.length) return '';
  const first = points.value[0];
  const last = points.value[points.value.length - 1];
  return `${linePath.value} L${last[0]},${props.height} L${first[0]},${props.height} Z`;
});
</script>
