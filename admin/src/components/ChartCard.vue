<template>
  <section class="card flex flex-col p-4">
    <header class="mb-2 flex items-start justify-between gap-2">
      <div class="min-w-0">
        <h3 class="text-[14px] font-semibold text-ink-900">{{ title }}</h3>
        <p v-if="subtitle" class="mt-0.5 text-[12px] text-ink-400">{{ subtitle }}</p>
      </div>
      <div class="flex shrink-0 items-center gap-1">
        <slot name="actions" />
      </div>
    </header>
    <div class="relative w-full" :style="{ height: `${height}px` }">
      <div ref="el" class="h-full w-full" />
      <div
        v-if="empty"
        class="absolute inset-0 grid place-items-center bg-white/70 text-[12px] text-ink-400"
      >
        暂无数据
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import echarts from '@/utils/charts';

const props = withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    option: Record<string, any>;
    height?: number;
    empty?: boolean;
  }>(),
  { height: 260, empty: false }
);

const el = ref<HTMLDivElement | null>(null);
let chart: ReturnType<typeof echarts.init> | null = null;
let observer: ResizeObserver | null = null;

function render() {
  if (!chart || !props.option) return;
  chart.setOption(props.option, true);
}

onMounted(() => {
  if (!el.value) return;
  chart = echarts.init(el.value);
  render();
  observer = new ResizeObserver(() => chart && chart.resize());
  observer.observe(el.value);
});

watch(
  () => props.option,
  () => render(),
  { deep: true }
);

onActivated(() => chart && chart.resize());

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  chart?.dispose();
  chart = null;
});
</script>
