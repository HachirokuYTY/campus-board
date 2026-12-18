<template>
  <div class="grid min-h-screen place-items-center bg-page px-6">
    <div class="card w-full max-w-[460px] px-8 py-10 text-center">
      <div class="mx-auto grid h-24 w-24 place-items-center rounded-[28px] bg-[#FAFAFA] text-4xl">🧭</div>
      <h1 class="mt-6 text-[20px] font-semibold text-ink-900">页面走丢了</h1>
      <p class="mt-2 text-[13px] leading-6 text-ink-400">
        你访问的页面不存在，可能是链接过期或菜单已调整。
      </p>
      <div class="mt-7 flex justify-center gap-2">
        <el-button type="primary" @click="router.push('/dashboard')">返回首页</el-button>
        <el-button @click="router.back()">返回上一页</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();
</script>
