<template>
  <header class="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white px-5">
    <button class="btn-icon" title="折叠 / 展开侧边栏" @click="app.toggleSidebar()">
      <PanelLeft :size="18" />
    </button>

    <nav class="flex items-center gap-1.5 text-[13px]">
      <span class="text-ink-600">{{ crumb.group }}</span>
      <ChevronRight :size="13" class="text-ink-300" />
      <span class="font-medium text-ink-900">{{ crumb.title }}</span>
    </nav>

    <div class="ml-auto flex items-center gap-2">
      <GlobalSearch class="hidden w-[360px] md:block xl:w-[400px]" />

      <el-popover placement="bottom-end" :width="300" trigger="click" popper-class="!p-0" @show="loadTodos">
        <template #reference>
          <button class="btn-icon relative" title="待办提醒">
            <Bell :size="18" />
            <span
              v-if="app.todoBadge > 0"
              class="absolute -right-0.5 -top-0.5 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-[#F5483B] px-1 text-[10px] font-medium leading-none text-white"
            >
              {{ app.todoBadge > 99 ? '99+' : app.todoBadge }}
            </span>
          </button>
        </template>

        <div class="border-b border-line px-4 py-3">
          <p class="text-[13px] font-medium text-ink-900">待办提醒</p>
          <p class="mt-0.5 text-[11.5px] text-ink-400">共 {{ app.todoBadge }} 项待处理，点击直达工作台</p>
        </div>
        <div v-if="todoLoading" class="px-4 py-6 text-center text-[12px] text-ink-400">加载中…</div>
        <div v-else class="p-1.5">
          <button
            v-for="todo in todoList"
            :key="todo.key"
            class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-[#FAFAFA]"
            @click="goTodo(todo.path)"
          >
            <span class="grid h-7 w-7 place-items-center rounded-md" :class="todo.bg">
              <component :is="todo.icon" :size="14" :class="todo.color" />
            </span>
            <span class="flex-1 text-[13px] text-ink-700">{{ todo.label }}</span>
            <span class="rounded-full bg-brand-50 px-2 py-0.5 text-[12px] font-medium text-brand-500 num">
              {{ todo.count }}
            </span>
          </button>
        </div>
      </el-popover>

      <span class="mx-1 h-5 w-px bg-line" />

      <el-dropdown trigger="click" @command="onCommand">
        <button class="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-[#FAFAFA]">
          <span class="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-[13px] font-medium text-white">
            {{ (auth.admin?.name || 'A').slice(0, 1) }}
          </span>
          <span class="hidden text-left leading-tight sm:block">
            <span class="block text-[13px] font-medium text-ink-900">{{ auth.admin?.name || '管理员' }}</span>
            <span class="block text-[11px] text-ink-400">{{ auth.admin?.roleName || '运营' }}</span>
          </span>
          <ChevronDown :size="14" class="text-ink-400" />
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">
              <User :size="14" class="mr-2 text-ink-400" />个人信息
            </el-dropdown-item>
            <el-dropdown-item command="password">
              <Lock :size="14" class="mr-2 text-ink-400" />修改密码
            </el-dropdown-item>
            <el-dropdown-item command="logout" divided>
              <LogOut :size="14" class="mr-2 text-[#F5483B]" />退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <el-dialog v-model="profileVisible" title="个人信息" width="420px">
      <div class="flex items-center gap-4 pb-2">
        <span class="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-xl font-medium text-white">
          {{ (auth.admin?.name || 'A').slice(0, 1) }}
        </span>
        <div class="leading-6">
          <p class="text-[16px] font-semibold text-ink-900">{{ auth.admin?.name }}</p>
          <p class="text-[12px] text-ink-400">账号 {{ auth.admin?.account }} · {{ auth.admin?.roleName }}</p>
        </div>
      </div>
      <div class="mt-2 space-y-2 rounded-xl bg-[#FAFAFA] p-4 text-[13px]">
        <div class="flex justify-between"><span class="text-ink-400">角色标识</span><span>{{ auth.admin?.roleCode }}</span></div>
        <div class="flex justify-between"><span class="text-ink-400">权限数量</span><span class="num">{{ auth.isSuper ? '全部（超级管理员）' : `${auth.perms.length} 项` }}</span></div>
        <div class="flex justify-between"><span class="text-ink-400">登录方式</span><span>账号密码 + 图形验证码</span></div>
      </div>
      <template #footer>
        <el-button type="primary" @click="profileVisible = false">知道了</el-button>
      </template>
    </el-dialog>

    <PasswordDialog v-model="passwordVisible" />
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import {
  Bell,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Flag,
  LogOut,
  Lock,
  PanelLeft,
  Scale,
  User,
} from 'lucide-vue-next';
import GlobalSearch from './GlobalSearch.vue';
import PasswordDialog from '@/components/PasswordDialog.vue';
import { useAppStore } from '@/stores/app';
import { useAuthStore } from '@/stores/auth';
import { useTabsStore } from '@/stores/tabs';
import { findMenuByPath } from '@/router/routes';
import { getOverview, type OverviewData } from '@/api/dashboard';

const route = useRoute();
const router = useRouter();
const app = useAppStore();
const auth = useAuthStore();
const tabs = useTabsStore();

const profileVisible = ref(false);
const passwordVisible = ref(false);
const todoLoading = ref(false);
const todos = ref<OverviewData['todos'] | null>(null);

const crumb = computed(() => {
  const found = findMenuByPath(route.path);
  return {
    group: found?.group || (route.meta.group as string) || '运营后台',
    title: (route.meta.title as string) || '概览',
  };
});

const todoList = computed(() => {
  const t = todos.value;
  if (!t) return [];
  return [
    { key: 'task', label: '待审核任务', count: t.pendingTasks, path: '/task/review', icon: ClipboardCheck, bg: 'bg-brand-50', color: 'text-brand-500' },
    { key: 'verify', label: '待审核认证', count: t.pendingVerify, path: '/verify', icon: BadgeCheck, bg: 'bg-[#EAF7F2]', color: 'text-[#3ECFA0]' },
    { key: 'dispute', label: '待处理纠纷', count: t.pendingDisputes, path: '/task/arbitration', icon: Scale, bg: 'bg-[#F3EEFE]', color: 'text-[#8B5CF6]' },
    { key: 'report', label: '待受理举报', count: t.pendingReports, path: '/report', icon: Flag, bg: 'bg-[#FFF7E6]', color: 'text-[#FFB800]' },
  ];
});

async function loadTodos() {
  todoLoading.value = true;
  try {
    const data = await getOverview('today');
    todos.value = data.todos;
    app.setTodoBadge(data.todos.pendingTasks + data.todos.pendingVerify + data.todos.pendingDisputes);
  } catch (e) {
    console.error('加载待办失败', e);
  } finally {
    todoLoading.value = false;
  }
}

onMounted(loadTodos);

function goTodo(path: string) {
  router.push(path);
}

async function onCommand(command: string) {
  if (command === 'profile') profileVisible.value = true;
  if (command === 'password') passwordVisible.value = true;
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('退出后需要重新登录，确定退出吗？', '退出登录', {
        confirmButtonText: '退出',
        cancelButtonText: '取消',
        type: 'warning',
      });
      await auth.logout();
      tabs.reset();
      router.replace('/login');
    } catch (e) {
      // 取消退出
    }
  }
}
</script>
