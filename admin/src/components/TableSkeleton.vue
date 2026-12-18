<template>
  <div class="space-y-3 p-4">
    <div v-for="i in rows" :key="i" class="flex items-center gap-4">
      <div class="skeleton-bar h-8 w-8 rounded-full" />
      <div class="skeleton-bar h-3.5 flex-1 rounded" />
      <div class="skeleton-bar h-3.5 w-24 rounded" />
      <div class="skeleton-bar h-3.5 w-16 rounded" />
      <div class="skeleton-bar h-3.5 w-20 rounded" />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 8 });
</script>
