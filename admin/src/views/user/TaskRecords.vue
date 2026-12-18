<template>
  <div v-if="!records.length" class="py-8">
    <EmptyState :title="empty" emoji="📋" />
  </div>
  <ul v-else class="divide-y divide-[#F2F3F5]">
    <li v-for="record in records" :key="record.id" class="flex items-center justify-between gap-3 py-2.5">
      <div class="min-w-0">
        <p class="truncate text-[12.5px] text-ink-900">{{ record.title }}</p>
        <p class="mt-0.5 text-[11px] text-ink-400">
          {{ record.tags || '未分类' }} · {{ formatDateTime(record.created_at) }}
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-3">
        <StatusTag type="task" :status="record.status" />
        <MoneyText :value="record.budget" strong />
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import EmptyState from '@/components/EmptyState.vue';
import StatusTag from '@/components/StatusTag.vue';
import MoneyText from '@/components/MoneyText.vue';
import { formatDateTime } from '@/utils/format';

defineProps<{ records: any[]; empty?: string }>();
</script>
