<template>
  <button
    class="card group relative flex h-[176px] flex-col items-stretch overflow-hidden p-4 text-left transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_8px_20px_rgba(31,35,41,.08)]"
    @click="emit('open')"
  >
    <div class="flex items-start justify-between">
      <span class="text-[12px] text-ink-400">{{ card.label }}</span>
      <span
        v-if="card.growth !== null && card.growth !== undefined"
        class="flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium num"
        :class="card.growth >= 0 ? 'bg-[#EAF7F2] text-[#1F9E7A]' : 'bg-[#FDECEA] text-[#C93A2E]'"
      >
        <component :is="card.growth >= 0 ? ArrowUpRight : ArrowDownRight" :size="11" />
        {{ Math.abs(card.growth).toFixed(1) }}%
      </span>
      <span v-else class="rounded-full bg-[#F2F3F5] px-1.5 py-0.5 text-[11px] text-ink-400">实时</span>
    </div>

    <div class="mt-2 flex items-baseline gap-1">
      <span class="num text-[27px] font-semibold leading-none tracking-tight text-ink-900">
        {{ display }}
      </span>
      <span class="text-[11.5px] text-ink-400">{{ card.unit }}</span>
    </div>

    <div class="mt-auto">
      <Sparkline :data="card.spark" :width="200" :height="44" class="w-full" />
    </div>

    <span
      class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-300 opacity-0 transition-opacity group-hover:opacity-100"
    >
      <ArrowRight :size="15" />
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-vue-next';
import Sparkline from '@/components/Sparkline.vue';
import type { MetricCard } from '@/api/dashboard';

const props = defineProps<{ card: MetricCard }>();
const emit = defineEmits<{ (e: 'open'): void }>();

const display = computed(() => {
  const v = Number(props.card.value) || 0;
  if (props.card.unit === '元') {
    return v >= 10000 ? `${(v / 10000).toFixed(1)}w` : v.toFixed(0);
  }
  return v.toLocaleString('zh-CN');
});
</script>
