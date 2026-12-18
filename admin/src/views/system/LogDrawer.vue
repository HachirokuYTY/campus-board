<template>
  <DrawerShell v-model="visible" title="操作日志详情" :subtitle="log ? `${log.module} · ${log.action}` : ''" size="560px">
    <div v-if="loading" class="space-y-3">
      <div class="card h-[160px] p-4" />
      <div class="card h-[200px] p-4" />
    </div>

    <template v-else-if="log">
      <div class="card p-4">
        <div class="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12.5px]">
          <div class="flex justify-between gap-2"><span class="text-ink-400">操作人</span><span class="text-ink-900">{{ log.admin_name || '系统' }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-ink-400">模块</span><span class="text-ink-900">{{ log.module }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-ink-400">动作</span><span class="text-ink-900">{{ log.action }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-ink-400">对象</span><span class="num text-ink-900">{{ log.target_type }} #{{ log.target_id }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-ink-400">金额</span><span class="num text-ink-900">{{ log.amount ? `${log.amount.toFixed(2)} 积分` : '—' }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-ink-400">IP</span><span class="num text-ink-900">{{ log.ip || '—' }}</span></div>
          <div class="col-span-2 flex justify-between gap-2"><span class="text-ink-400">时间</span><span class="num text-ink-900">{{ formatDateTime(log.created_at) }}</span></div>
        </div>
        <div v-if="log.reason" class="mt-3 rounded-lg bg-[#FFF9E8] px-3 py-2 text-[12px] leading-5 text-[#8A6100]">
          原因：{{ log.reason }}
        </div>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div class="card p-3.5">
          <p class="text-[12px] font-medium text-ink-600">变更前</p>
          <pre class="mt-2 max-h-[260px] overflow-auto rounded-lg bg-[#FAFAFA] p-2.5 text-[11px] leading-5 text-ink-600">{{ log.before_text || '无' }}</pre>
        </div>
        <div class="card p-3.5">
          <p class="text-[12px] font-medium text-ink-600">变更后</p>
          <pre class="mt-2 max-h-[260px] overflow-auto rounded-lg bg-[#F4FBF8] p-2.5 text-[11px] leading-5 text-[#1F6E58]">{{ log.after_text || '无' }}</pre>
        </div>
      </div>
    </template>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </DrawerShell>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import DrawerShell from '@/components/DrawerShell.vue';
import { getLog } from '@/api/system';
import { formatDateTime } from '@/utils/format';

const props = defineProps<{ logId: number | null }>();
const visible = defineModel<boolean>({ default: false });

const log = ref<any>(null);
const loading = ref(false);

watch(visible, async (v) => {
  if (!v || !props.logId) return;
  loading.value = true;
  try {
    log.value = await getLog(props.logId);
  } catch (e) {
    console.error('加载日志详情失败', e);
  } finally {
    loading.value = false;
  }
});
</script>
