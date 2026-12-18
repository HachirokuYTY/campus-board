<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">管理员管理</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">开通后台账号、分配角色与停用离职人员，所有操作写入审计日志</p>
      </div>
      <el-button v-perm="'system:admin'" type="primary" @click="openEditor(null)">新增管理员</el-button>
    </div>

    <div class="card overflow-hidden">
      <TableSkeleton v-if="loading" :rows="5" />
      <el-table v-else :data="list" style="width: 100%" :row-style="{ height: '64px' }">
        <el-table-column label="管理员" min-width="200">
          <template #default="{ row }">
            <div class="flex items-center gap-2.5">
              <span class="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-[13px] font-medium text-brand-500">
                {{ (row.name || row.account).slice(0, 1) }}
              </span>
              <div>
                <p class="text-[13px] font-medium text-ink-900">
                  {{ row.name }}
                  <span v-if="row.id === auth.admin?.id" class="ml-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-600">当前登录</span>
                </p>
                <p class="mt-0.5 num text-[11px] text-ink-400">{{ row.account }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="角色" width="150">
          <template #default="{ row }">
            <span class="rounded-md bg-[#FAFAFA] px-2 py-1 text-[12px] text-ink-600">{{ row.role_name || row.role_code }}</span>
            <span v-if="row.is_super" class="ml-1 text-[10px] text-brand-500">超管</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span
              class="inline-flex items-center gap-1 rounded-md px-2 py-[3px] text-[12px]"
              :class="row.status ? 'bg-[#EAF7F2] text-[#1F9E7A]' : 'bg-[#F2F3F5] text-[#646A73]'"
            >
              <span class="h-1.5 w-1.5 rounded-full" :class="row.status ? 'bg-[#3ECFA0]' : 'bg-[#BBBFC4]'" />
              {{ row.status ? '启用' : '已停用' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="最近登录" width="180">
          <template #default="{ row }">
            <p class="num text-[12px] text-ink-600">{{ row.last_login_at ? formatDateTime(row.last_login_at) : '从未登录' }}</p>
            <p class="mt-0.5 num text-[11px] text-ink-300">{{ row.last_login_ip || '—' }}</p>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="150">
          <template #default="{ row }">
            <span class="num text-[12px] text-ink-400">{{ formatDateTime(row.created_at) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button v-perm="'system:admin'" link type="primary" size="small" @click="openEditor(row)">编辑</el-button>
            <el-button v-perm="'system:admin'" link size="small" @click="openPassword(row)">重置密码</el-button>
            <el-button
              v-if="row.id !== auth.admin?.id"
              v-perm="'system:admin'"
              link
              size="small"
              class="!text-[#F5483B]"
              @click="remove(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="editorVisible" :title="editing ? '编辑管理员' : '新增管理员'" width="480px" destroy-on-close>
      <div class="space-y-3">
        <div v-if="!editing">
          <label class="mb-1.5 block text-[12px] text-ink-600">登录账号</label>
          <el-input v-model="form.account" maxlength="20" placeholder="3-20 位字母、数字或下划线" />
        </div>
        <div v-else class="rounded-lg bg-[#FAFAFA] px-3 py-2 text-[12px] text-ink-500">
          账号：<span class="num text-ink-900">{{ editing.account }}</span>
        </div>
        <div>
          <label class="mb-1.5 block text-[12px] text-ink-600">姓名</label>
          <el-input v-model="form.name" maxlength="12" placeholder="真实姓名或花名" />
        </div>
        <div v-if="!editing">
          <label class="mb-1.5 block text-[12px] text-ink-600">初始密码</label>
          <el-input v-model="form.password" type="password" show-password placeholder="至少 8 位，含字母与数字" />
        </div>
        <div>
          <label class="mb-1.5 block text-[12px] text-ink-600">角色</label>
          <el-select v-model="form.role_code" class="!w-full">
            <el-option v-for="r in roles" :key="r.code" :label="r.name" :value="r.code" />
          </el-select>
        </div>
        <div v-if="editing" class="flex items-center justify-between rounded-lg bg-[#FAFAFA] px-3 py-2">
          <div>
            <p class="text-[12.5px] text-ink-700">账号启用</p>
            <p class="mt-0.5 text-[11px] text-ink-400">停用后该账号无法登录，可随时恢复</p>
          </div>
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </div>
      </div>
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="pwdVisible" title="重置登录密码" width="440px" destroy-on-close>
      <p class="mb-3 rounded-lg bg-[#FFF9E8] px-3 py-2 text-[12px] text-[#8A6100]">
        将为 <b>{{ pwdTarget?.name }}</b>（{{ pwdTarget?.account }}）设置新密码，旧密码立即失效。
      </p>
      <el-input v-model="newPassword" type="password" show-password placeholder="新密码：至少 8 位，含字母与数字" />
      <template #footer>
        <el-button @click="pwdVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="savePassword">确认重置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { defineOptions, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import TableSkeleton from '@/components/TableSkeleton.vue';
import {
  createAdmin,
  deleteAdmin,
  getAdmins,
  getRoles,
  resetAdminPassword,
  updateAdmin,
  type AdminRow,
  type RoleRow,
} from '@/api/system';
import { formatDateTime } from '@/utils/format';
import { useAuthStore } from '@/stores/auth';

defineOptions({ name: 'SystemAdminView' });

const auth = useAuthStore();
const list = ref<AdminRow[]>([]);
const roles = ref<RoleRow[]>([]);
const loading = ref(true);
const editorVisible = ref(false);
const editing = ref<AdminRow | null>(null);
const saving = ref(false);
const pwdVisible = ref(false);
const pwdTarget = ref<AdminRow | null>(null);
const newPassword = ref('');

const form = reactive({ account: '', name: '', password: '', role_code: '', status: 1 });

async function load() {
  loading.value = true;
  try {
    const [admins, roleList] = await Promise.all([getAdmins(), getRoles()]);
    list.value = admins;
    roles.value = roleList;
  } catch (e) {
    console.error('加载管理员失败', e);
  } finally {
    loading.value = false;
  }
}

function openEditor(row: AdminRow | null) {
  editing.value = row;
  form.account = row?.account || '';
  form.name = row?.name || '';
  form.password = '';
  form.role_code = row?.role_code || roles.value[0]?.code || 'ops';
  form.status = row?.status ?? 1;
  editorVisible.value = true;
}

async function save() {
  if (!editing.value) {
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.account)) return ElMessage.warning('账号需为 3-20 位字母、数字或下划线');
    if (!form.name.trim()) return ElMessage.warning('请填写姓名');
    if (!form.password || form.password.length < 8) return ElMessage.warning('初始密码至少 8 位');
  } else if (!form.name.trim()) {
    return ElMessage.warning('请填写姓名');
  }

  saving.value = true;
  try {
    if (editing.value) {
      await updateAdmin(editing.value.id, { name: form.name.trim(), role_code: form.role_code, status: form.status });
    } else {
      await createAdmin({ account: form.account.trim(), name: form.name.trim(), password: form.password, role_code: form.role_code });
    }
    ElMessage.success(editing.value ? '已保存' : '已创建');
    editorVisible.value = false;
    load();
  } catch (e) {
    console.error('保存管理员失败', e);
  } finally {
    saving.value = false;
  }
}

function openPassword(row: AdminRow) {
  pwdTarget.value = row;
  newPassword.value = '';
  pwdVisible.value = true;
}

async function savePassword() {
  if (!pwdTarget.value) return;
  if (!newPassword.value || newPassword.value.length < 8) return ElMessage.warning('新密码至少 8 位');
  saving.value = true;
  try {
    await resetAdminPassword(pwdTarget.value.id, newPassword.value);
    ElMessage.success('密码已重置');
    pwdVisible.value = false;
  } catch (e) {
    console.error('重置密码失败', e);
  } finally {
    saving.value = false;
  }
}

async function remove(row: AdminRow) {
  try {
    await ElMessageBox.confirm(`删除后 ${row.name}（${row.account}）将无法登录，确认删除？`, '删除管理员', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await deleteAdmin(row.id);
    ElMessage.success('已删除');
    load();
  } catch (e) {
    // 取消或失败
  }
}

onMounted(load);
</script>
