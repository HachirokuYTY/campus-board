<template>
  <div class="card mb-4 px-4 py-3">
    <div class="flex flex-wrap items-center gap-2.5">
      <div class="flex flex-1 flex-wrap items-center gap-2.5">
        <slot />
      </div>
      <div class="flex items-center gap-2">
        <slot name="actions" />
        <button
          v-if="hasMore"
          class="flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[12.5px] text-ink-600 transition-colors hover:border-brand-200 hover:text-brand-500"
          @click="expanded = !expanded"
        >
          更多筛选
          <ChevronDown :size="13" class="transition-transform" :class="expanded ? 'rotate-180' : ''" />
        </button>
      </div>
    </div>

    <div v-if="hasMore && expanded" class="mt-3 flex flex-wrap items-center gap-2.5 border-t border-line pt-3">
      <slot name="more" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from 'vue';
import { ChevronDown } from 'lucide-vue-next';

const slots = useSlots();
const expanded = ref(false);
const hasMore = computed(() => Boolean(slots.more));
</script>
