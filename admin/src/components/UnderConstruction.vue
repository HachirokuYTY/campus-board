<template>
  <div class="flex min-h-[520px] items-center justify-center">
    <div class="card w-full max-w-[520px] px-8 py-12 text-center">
      <div class="mx-auto grid h-20 w-20 place-items-center rounded-[26px] bg-gradient-to-br from-brand-50 to-[#FFF7E6] text-4xl">
        🚧
      </div>
      <h2 class="mt-5 text-[18px] font-semibold text-ink-900">{{ title }} · 建设中</h2>
      <p class="mx-auto mt-2 max-w-[360px] text-[13px] leading-6 text-ink-400">
        该模块属于第二批交付范围，菜单与权限位已预留。第一批已上线数据看板、用户与认证、任务审核与纠纷仲裁。
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-2">
        <el-button type="primary" @click="router.push('/dashboard')">回到数据看板</el-button>
        <el-button @click="router.push('/task/review')">去任务审核</el-button>
      </div>
      <div class="mt-7 grid grid-cols-3 gap-2 border-t border-line pt-5 text-[11.5px] text-ink-400">
        <div v-for="item in plans" :key="item" class="rounded-lg bg-[#FAFAFA] px-2 py-2">{{ item }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const title = computed(() => (route.meta.title as string) || '功能');
const plans = computed(() => {
  const map: Record<string, string[]> = {
    item: ['商品审核', '交易风控', '违规下架'],
    report: ['工单流转', '证据存档', '结果回执'],
    finance: ['资金流水', '提现审核', '对账导出'],
    'ops/content': ['故事墙审核', '话题运营', '推送配置'],
    'ops/member': ['成长值规则', '会员权益', '勋章配置'],
    'system/admin': ['管理员账号', '登录限制', '双人复核'],
    'system/role': ['角色管理', '菜单权限', '按钮权限'],
    'system/log': ['操作检索', '资金变更', '日志导出'],
    'system/config': ['审核规则', '敏感词库', '界面开关'],
  };
  return map[route.path] || ['功能排期', '权限预留', '数据准备'];
});
</script>
