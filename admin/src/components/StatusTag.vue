<template>
  <span
    class="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-[3px] text-[12px] font-medium leading-4"
    :class="meta.bg + ' ' + meta.text"
  >
    <span class="h-1.5 w-1.5 rounded-full" :class="meta.dot" />
    {{ meta.label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface StatusMeta {
  label: string;
  bg: string;
  text: string;
  dot: string;
}

const props = defineProps<{
  type: 'task' | 'review' | 'verify' | 'user' | 'dispute' | 'order' | 'report' | 'member' | 'item' | 'content' | 'withdraw';
  status: number | string;
  text?: string;
}>();

const MAPS: Record<string, Record<string, StatusMeta>> = {
  task: {
    0: { label: '待接单', bg: 'bg-brand-50', text: 'text-brand-600', dot: 'bg-brand-500' },
    1: { label: '待接单', bg: 'bg-brand-50', text: 'text-brand-600', dot: 'bg-brand-500' },
    2: { label: '进行中', bg: 'bg-[#EAF4FB]', text: 'text-[#2E7FB8]', dot: 'bg-[#4EA8DE]' },
    3: { label: '待验收', bg: 'bg-[#FFF7E6]', text: 'text-[#B77E00]', dot: 'bg-[#FFB800]' },
    4: { label: '已完成', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    5: { label: '已取消', bg: 'bg-[#F2F3F5]', text: 'text-[#646A73]', dot: 'bg-[#BBBFC4]' },
    6: { label: '纠纷中', bg: 'bg-[#F3EEFE]', text: 'text-[#7048D6]', dot: 'bg-[#8B5CF6]' },
  },
  review: {
    0: { label: '待审核', bg: 'bg-brand-50', text: 'text-brand-600', dot: 'bg-brand-500' },
    1: { label: '已通过', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    2: { label: '已驳回', bg: 'bg-[#FDECEA]', text: 'text-[#C93A2E]', dot: 'bg-[#F5483B]' },
  },
  verify: {
    0: { label: '未认证', bg: 'bg-[#F2F3F5]', text: 'text-[#646A73]', dot: 'bg-[#BBBFC4]' },
    1: { label: '已认证', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    2: { label: '认证驳回', bg: 'bg-[#FDECEA]', text: 'text-[#C93A2E]', dot: 'bg-[#F5483B]' },
  },
  user: {
    normal: { label: '正常', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    banned: { label: '已封禁', bg: 'bg-[#FDECEA]', text: 'text-[#C93A2E]', dot: 'bg-[#F5483B]' },
  },
  dispute: {
    0: { label: '待仲裁', bg: 'bg-brand-50', text: 'text-brand-600', dot: 'bg-brand-500' },
    1: { label: '处理中', bg: 'bg-[#EAF4FB]', text: 'text-[#2E7FB8]', dot: 'bg-[#4EA8DE]' },
    2: { label: '已判责', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
  },
  order: {
    0: { label: '托管中', bg: 'bg-[#EAF4FB]', text: 'text-[#2E7FB8]', dot: 'bg-[#4EA8DE]' },
    1: { label: '已结算', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    2: { label: '已退款', bg: 'bg-[#F2F3F5]', text: 'text-[#646A73]', dot: 'bg-[#BBBFC4]' },
  },
  report: {
    0: { label: '待受理', bg: 'bg-brand-50', text: 'text-brand-600', dot: 'bg-brand-500' },
    1: { label: '处理中', bg: 'bg-[#EAF4FB]', text: 'text-[#2E7FB8]', dot: 'bg-[#4EA8DE]' },
    2: { label: '已办结', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    3: { label: '已驳回', bg: 'bg-[#F2F3F5]', text: 'text-[#646A73]', dot: 'bg-[#BBBFC4]' },
  },
  member: {
    0: { label: '普通会员', bg: 'bg-[#F2F3F5]', text: 'text-[#646A73]', dot: 'bg-[#BBBFC4]' },
    1: { label: '银牌会员', bg: 'bg-[#F0F2F5]', text: 'text-[#5A6472]', dot: 'bg-[#9AA4B2]' },
    2: { label: '金牌会员', bg: 'bg-[#FFF7E6]', text: 'text-[#B77E00]', dot: 'bg-[#FFB800]' },
  },
  item: {
    0: { label: '在售', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    1: { label: '已下架', bg: 'bg-[#F2F3F5]', text: 'text-[#646A73]', dot: 'bg-[#BBBFC4]' },
    2: { label: '平台下架', bg: 'bg-[#FDECEA]', text: 'text-[#C93A2E]', dot: 'bg-[#F5483B]' },
  },
  content: {
    0: { label: '草稿', bg: 'bg-[#F2F3F5]', text: 'text-[#646A73]', dot: 'bg-[#BBBFC4]' },
    1: { label: '已发布', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    2: { label: '已下线', bg: 'bg-[#FAFAFA]', text: 'text-[#8F959E]', dot: 'bg-[#D9DBE0]' },
  },
  withdraw: {
    0: { label: '待审核', bg: 'bg-brand-50', text: 'text-brand-600', dot: 'bg-brand-500' },
    1: { label: '已打款', bg: 'bg-[#EAF7F2]', text: 'text-[#1F9E7A]', dot: 'bg-[#3ECFA0]' },
    2: { label: '已驳回', bg: 'bg-[#FDECEA]', text: 'text-[#C93A2E]', dot: 'bg-[#F5483B]' },
  },
};

const meta = computed<StatusMeta>(() => {
  const map = MAPS[props.type] || {};
  const found = map[String(props.status)];
  if (found) return props.text ? { ...found, label: props.text } : found;
  return {
    label: props.text || '未知',
    bg: 'bg-[#F2F3F5]',
    text: 'text-[#646A73]',
    dot: 'bg-[#BBBFC4]',
  };
});
</script>
