<template>
  <el-dialog v-model="visible" title="修改密码" width="420px" :close-on-click-modal="false" @closed="reset">
    <div class="space-y-4 px-1 pb-1">
      <div>
        <label class="mb-1.5 block text-[12px] text-ink-600">原密码</label>
        <el-input v-model="form.oldPassword" type="password" show-password placeholder="请输入当前密码" size="large" />
      </div>
      <div>
        <label class="mb-1.5 block text-[12px] text-ink-600">新密码</label>
        <el-input v-model="form.newPassword" type="password" show-password placeholder="至少 8 位，需包含字母与数字" size="large" />
      </div>
      <div>
        <label class="mb-1.5 block text-[12px] text-ink-600">确认新密码</label>
        <el-input v-model="form.confirm" type="password" show-password placeholder="再次输入新密码" size="large" />
      </div>
      <p class="rounded-lg bg-brand-50 px-3 py-2 text-[12px] leading-5 text-brand-600">
        修改成功后当前登录态将失效，需要用新密码重新登录。
      </p>
    </div>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">确认修改</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const visible = defineModel<boolean>({ default: false });
const auth = useAuthStore();
const router = useRouter();
const saving = ref(false);
const form = reactive({ oldPassword: '', newPassword: '', confirm: '' });

function reset() {
  form.oldPassword = '';
  form.newPassword = '';
  form.confirm = '';
}

async function submit() {
  if (!form.oldPassword) return ElMessage.warning('请输入原密码');
  if (form.newPassword.length < 8 || !/[a-zA-Z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) {
    return ElMessage.warning('新密码至少 8 位，且需包含字母和数字');
  }
  if (form.newPassword !== form.confirm) return ElMessage.warning('两次输入的新密码不一致');
  if (form.newPassword === form.oldPassword) return ElMessage.warning('新密码不能与原密码相同');

  saving.value = true;
  try {
    await auth.changePassword(form.oldPassword, form.newPassword);
    ElMessage.success('密码已更新，请重新登录');
    visible.value = false;
    auth.reset();
    router.replace('/login');
  } catch (e) {
    console.error('修改密码失败', e);
  } finally {
    saving.value = false;
  }
}
</script>
