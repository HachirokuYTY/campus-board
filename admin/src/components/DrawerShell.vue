<template>
  <el-drawer v-model="visible" :size="size" :with-header="false" destroy-on-close append-to-body>
    <div class="flex h-full flex-col bg-page">
      <header class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-5">
        <div class="min-w-0">
          <p class="truncate text-[15px] font-semibold text-ink-900">{{ title }}</p>
          <p v-if="subtitle" class="mt-0.5 truncate text-[11.5px] text-ink-400">{{ subtitle }}</p>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <slot name="headerActions" />
          <button class="btn-icon" title="关闭" @click="visible = false">
            <X :size="17" />
          </button>
        </div>
      </header>

      <div class="min-h-0 flex-1 overflow-y-auto p-4">
        <slot />
      </div>

      <footer
        v-if="$slots.footer"
        class="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-white px-5 py-3"
      >
        <slot name="footer" />
      </footer>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { X } from 'lucide-vue-next';

withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    size?: string;
  }>(),
  { size: '560px' }
);

const visible = defineModel<boolean>({ default: false });
</script>
