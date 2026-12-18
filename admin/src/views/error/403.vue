<template>
  <div class="grid min-h-screen place-items-center bg-page px-6">
    <div class="card w-full max-w-[480px] px-8 py-10 text-center">
      <div class="mx-auto grid h-24 w-24 place-items-center rounded-[28px] border-2 border-dashed border-brand-200 bg-brand-50 text-4xl">
        🔒
      </div>
      <h1 class="mt-6 text-[20px] font-semibold text-ink-900">无该菜单权限</h1>
      <p class="mt-2 text-[13px] leading-6 text-ink-400">
        当前账号（{{ auth.admin?.roleName || '未知角色' }}）没有访问该页面的权限。<br />
        请联系超级管理员开通，或把下面的权限码发给管理员。
      </p>

      <div v-if="perm" class="mx-auto mt-4 flex max-w-[300px] items-center gap-2 rounded-lg bg-[#FAFAFA] px-3 py-2">
        <span class="text-[11.5px] text-ink-400">权限码</span>
        <code class="flex-1 text-left text-[12.5px] font-medium text-ink-900">{{ perm }}</code>
        <button class="text-[11.5px] text-brand-500 hover:text-brand-600" @click="copy">复制</button>
      </div>

      <p v-if="from" class="mt-2 truncate text-[11.5px] text-ink-300">来源：{{ from }}</p>

      <div class="mt-7 flex justify-center gap-2">
        <el-button type="primary" @click="applyVisible = true">申请权限</el-button>
        <el-button @click="router.push('/dashboard')">返回首页</el-button>
      </div>
    </div>

    <el-dialog v-model="applyVisible" title="申请权限" width="440px">
      <div class="space-y-3 text-[13px] leading-6 text-ink-600">
        <p>请把以下信息发送给超级管理员，开通后会立即生效（重新登录即可）：</p>
        <div class="rounded-xl bg-[#FAFAFA] p-3.5 text-[12.5px]">
          <p>管理员：{{ auth.admin?.name }}（{{ auth.admin?.account }}）</p>
          <p>角色：{{ auth.admin?.roleName }}</p>
          <p>申请权限码：<span class="font-medium text-brand-600">{{ perm || '未识别' }}</span></p>
          <p>申请时间：{{ now }}</p>
        </div>
        <p class="text-[11.5px] text-ink-400">提示：权限由角色统一配置，超级管理员可在「系统 / 角色权限」中调整。</p>
      </div>
      <template #footer>
        <el-button @click="applyVisible = false">关闭</el-button>
        <el-button type="primary" @click="copyAll">复制申请信息</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '@/stores/auth';
import { formatDateTime } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const applyVisible = ref(false);

const perm = computed(() => (route.query.perm as string) || '');
const from = computed(() => (route.query.from as string) || '');
const now = formatDateTime(new Date());

async function copy() {
  try {
    await navigator.clipboard.writeText(perm.value);
    ElMessage.success('权限码已复制');
  } catch (e) {
    ElMessage.warning('复制失败，请手动选中复制');
  }
}

async function copyAll() {
  const text = `管理员：${auth.admin?.name}（${auth.admin?.account}）\n角色：${auth.admin?.roleName}\n申请权限码：${perm.value}\n来源页面：${from.value}\n申请时间：${now}`;
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('申请信息已复制');
    applyVisible.value = false;
  } catch (e) {
    ElMessage.warning('复制失败，请手动复制');
  }
}
</script>
