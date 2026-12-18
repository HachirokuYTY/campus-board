<template>
  <div class="flex min-h-screen bg-white">
    <aside
      class="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#FF8A3D] via-[#FF7A45] to-[#FFC24D] px-14 py-12 text-white lg:flex"
    >
      <div class="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-white/15 blur-2xl" />
      <div class="pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-white/10 blur-3xl" />

      <div class="relative flex items-center gap-3">
        <span class="grid h-11 w-11 place-items-center rounded-2xl bg-white/20 text-xl backdrop-blur">🧾</span>
        <div class="leading-tight">
          <p class="text-[16px] font-semibold">校园委托</p>
          <p class="text-[11.5px] text-white/70">CAMPUS TASK ADMIN</p>
        </div>
      </div>

      <div class="relative">
        <p class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11.5px] backdrop-blur">
          <span class="h-1.5 w-1.5 rounded-full bg-white" />
          运营管理后台 · 第一批
        </p>
        <h1 class="mt-5 text-[34px] font-bold leading-[1.25] tracking-tight">
          让校园互助<br />更简单
        </h1>
        <p class="mt-3 max-w-[320px] text-[13.5px] leading-6 text-white/80">
          审核、仲裁、风控、数据看板，一个后台管好校园里的每一次委托。
        </p>

        <div class="mt-10 flex items-end gap-4">
          <div
            v-for="card in cards"
            :key="card.emoji"
            class="flex h-[118px] w-[132px] flex-col justify-between rounded-2xl border border-white/30 bg-white/20 p-3.5 shadow-[0_10px_24px_rgba(180,60,0,.16)] backdrop-blur-md transition-transform hover:-translate-y-1"
            :class="card.tilt"
          >
            <span class="text-[28px] leading-none drop-shadow">{{ card.emoji }}</span>
            <div>
              <p class="text-[12.5px] font-medium leading-4">{{ card.title }}</p>
              <p class="mt-1 whitespace-nowrap text-[10px] text-white/75">{{ card.desc }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="relative">
        <p class="mt-6 text-[11px] text-white/60">© 2026 校园委托平台 · 运营中心</p>
      </div>
    </aside>

    <main class="flex w-full flex-col lg:w-[54%]">
      <div class="flex items-center justify-end gap-4 px-8 py-6 text-[12px] text-ink-400">
        <span>遇到登录问题？</span>
        <a class="font-medium text-brand-500 hover:text-brand-600" href="javascript:void(0)">联系超级管理员</a>
      </div>

      <div class="flex flex-1 items-center justify-center px-6 pb-16">
        <div class="w-full max-w-[380px] animate-in fade-in slide-in-from-bottom-2 duration-500">
          <h2 class="text-[24px] font-semibold tracking-tight text-ink-900">欢迎回来</h2>
          <p class="mt-1.5 text-[13px] text-ink-400">请使用管理员账号登录，继续处理今天的委托与审核。</p>

          <div
            v-if="bannedMsg"
            class="mt-5 flex items-start gap-2 rounded-xl border border-[#F5483B]/20 bg-[#FDECEA] px-3.5 py-3 text-[12.5px] leading-5 text-[#C93A2E]"
          >
            <Lock :size="15" class="mt-0.5 shrink-0" />
            <div>
              <p class="font-medium">{{ bannedMsg }}</p>
              <p class="mt-0.5 text-[11.5px] text-[#C93A2E]/80">如需恢复使用，请联系超级管理员核实身份后启用。</p>
            </div>
          </div>

          <div
            v-else-if="errorMsg"
            class="mt-5 flex items-start gap-2 rounded-xl border border-[#F5483B]/20 bg-[#FDECEA] px-3.5 py-3 text-[12.5px] leading-5 text-[#C93A2E]"
          >
            <AlertCircle :size="15" class="mt-0.5 shrink-0" />
            <span>{{ errorMsg }}</span>
          </div>

          <form class="mt-6 space-y-4" @submit.prevent="submit">
            <div>
              <label class="mb-1.5 block text-[12.5px] text-ink-600">管理员账号</label>
              <div class="flex h-11 items-center gap-2 rounded-lg border border-[#E5E6EB] px-3 transition-all focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-50">
                <User :size="16" class="shrink-0 text-ink-300" />
                <input
                  v-model.trim="form.account"
                  type="text"
                  autocomplete="username"
                  placeholder="请输入账号，如 admin"
                  class="h-full w-full border-0 bg-transparent text-[13.5px] outline-none placeholder:text-ink-300"
                />
              </div>
            </div>

            <div>
              <label class="mb-1.5 block text-[12.5px] text-ink-600">登录密码</label>
              <div class="flex h-11 items-center gap-2 rounded-lg border border-[#E5E6EB] px-3 transition-all focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-50">
                <Lock :size="16" class="shrink-0 text-ink-300" />
                <input
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="请输入密码"
                  class="h-full w-full border-0 bg-transparent text-[13.5px] outline-none placeholder:text-ink-300"
                />
                <button type="button" class="shrink-0 text-ink-300 hover:text-ink-600" @click="showPassword = !showPassword">
                  <EyeOff v-if="showPassword" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </div>
            </div>

            <div>
              <label class="mb-1.5 block text-[12.5px] text-ink-600">图形验证码</label>
              <div class="flex items-center gap-2.5">
                <div class="flex h-11 flex-1 items-center gap-2 rounded-lg border border-[#E5E6EB] px-3 transition-all focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-50">
                  <ShieldCheck :size="16" class="shrink-0 text-ink-300" />
                  <input
                    v-model.trim="form.captcha"
                    type="text"
                    maxlength="4"
                    placeholder="请输入右侧字符"
                    class="h-full w-full border-0 bg-transparent text-[13.5px] uppercase tracking-widest outline-none placeholder:tracking-normal placeholder:text-ink-300"
                  />
                </div>
                <button
                  type="button"
                  class="captcha-box h-11 w-[120px] shrink-0 overflow-hidden rounded-lg border border-[#E5E6EB] bg-brand-50"
                  title="点击刷新验证码"
                  @click="loadCaptcha"
                >
                  <span v-if="captchaLoading" class="grid h-full place-items-center text-[11px] text-ink-400">加载中…</span>
                  <span v-else class="block h-full w-full" v-html="captchaSvg" />
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between pt-1">
              <label class="flex cursor-pointer items-center gap-1.5 text-[12.5px] text-ink-600">
                <input v-model="remember" type="checkbox" class="h-3.5 w-3.5 rounded border-[#D9DBE0] accent-[#FF7A45]" />
                记住我
              </label>
              <button type="button" class="text-[12.5px] text-brand-500 hover:text-brand-600" @click="forgot">
                忘记密码？
              </button>
            </div>

            <button
              type="submit"
              class="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-[14px] font-medium text-white shadow-[0_6px_16px_rgba(255,122,69,.32)] transition-all hover:bg-brand-400 active:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-70"
              :disabled="loading"
            >
              <Loader2 v-if="loading" :size="16" class="animate-spin" />
              {{ loading ? '正在登录…' : '登 录' }}
            </button>
          </form>

        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from 'lucide-vue-next';
import { getCaptcha } from '@/api/auth';
import { useAuthStore } from '@/stores/auth';
import { useTabsStore } from '@/stores/tabs';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const tabs = useTabsStore();

const form = reactive({ account: '', password: '', captcha: '', captchaId: '' });
const captchaSvg = ref('');
const captchaLoading = ref(false);
const loading = ref(false);
const showPassword = ref(false);
const remember = ref(true);
const errorMsg = ref('');
const bannedMsg = ref('');

const cards = [
  { emoji: '📦', title: '快递代取', desc: '菜鸟驿站直达楼下', tilt: '-rotate-3' },
  { emoji: '🖨️', title: '打印配送', desc: '讲义论文顺路带', tilt: 'rotate-2' },
  { emoji: '🧋', title: '奶茶拼单', desc: '第二杯半价', tilt: '-rotate-1' },
];


async function loadCaptcha() {
  captchaLoading.value = true;
  try {
    const res = await getCaptcha();
    captchaSvg.value = res.svg;
    form.captchaId = res.captchaId;
    form.captcha = '';
  } catch (e) {
    console.error('获取验证码失败', e);
  } finally {
    captchaLoading.value = false;
  }
}

onMounted(() => {
  const saved = localStorage.getItem('campus_admin_account');
  if (saved) {
    form.account = saved;
    remember.value = true;
  }
  if (auth.token) router.replace('/dashboard');
  loadCaptcha();
});

onUnmounted(() => {
  captchaSvg.value = '';
});

async function submit() {
  errorMsg.value = '';
  bannedMsg.value = '';
  // 兼容从表格/文档里复制粘贴带空格的情况
  form.account = form.account.trim();
  form.captcha = form.captcha.trim();
  if (!form.account) return (errorMsg.value = '请输入管理员账号');
  if (!form.password) return (errorMsg.value = '请输入登录密码');
  if (!form.captcha) return (errorMsg.value = '请输入图形验证码');

  loading.value = true;
  try {
    await auth.login(
      {
        account: form.account,
        password: form.password,
        captchaId: form.captchaId,
        captcha: form.captcha,
      },
      remember.value
    );
    if (remember.value) localStorage.setItem('campus_admin_account', form.account);
    else localStorage.removeItem('campus_admin_account');

    tabs.reset();
    ElMessage.success(`欢迎回来，${auth.admin?.name || '管理员'}`);
    const redirect = (route.query.redirect as string) || '/dashboard';
    router.replace(redirect);
  } catch (err: any) {
    const status = err?.response?.status;
    const body = err?.response?.data || {};
    if (status === 403) {
      bannedMsg.value = body.message || '账号已停用，请联系超级管理员';
    } else {
      errorMsg.value = body.message || '登录失败，请检查账号与密码';
    }
    await loadCaptcha();
  } finally {
    loading.value = false;
  }
}

function forgot() {
  ElMessage.info('后台账号由超级管理员统一开通，请联系超级管理员重置密码');
}
</script>

<style scoped>
.captcha-box :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
