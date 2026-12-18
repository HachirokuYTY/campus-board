<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">角色权限</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">按角色分配菜单与按钮权限，前端隐藏 + 后端拦截双重校验</p>
      </div>
      <el-button v-perm="'system:role'" type="primary" @click="openEditor(null)">新建角色</el-button>
    </div>

    <div v-if="loading" class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div v-for="i in 3" :key="i" class="card h-[190px] p-4" />
    </div>

    <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <article v-for="role in roles" :key="role.code" class="card p-4 transition-all hover:shadow-[0_8px_20px_rgba(31,35,41,.08)]">
        <div class="flex items-start justify-between">
          <div>
            <div class="flex items-center gap-1.5">
              <p class="text-[14px] font-semibold text-ink-900">{{ role.name }}</p>
              <span v-if="role.is_super" class="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-600">超管</span>
            </div>
            <p class="mt-0.5 num text-[11px] text-ink-400">{{ role.code }}</p>
          </div>
          <span class="num text-[11px] text-ink-400">{{ role.adminCount }} 人</span>
        </div>

        <div class="mt-3 rounded-lg bg-[#FAFAFA] px-3 py-2">
          <p class="text-[11px] text-ink-400">权限范围</p>
          <p class="mt-0.5 text-[12.5px] text-ink-900">
            {{ role.is_super ? '全部权限' : `${role.perms.length} 项权限` }}
          </p>
        </div>

        <div class="mt-2 flex flex-wrap gap-1">
          <span
            v-for="p in (role.is_super ? ['*'] : role.perms).slice(0, 5)"
            :key="p"
            class="rounded bg-white px-1.5 py-0.5 text-[10.5px] text-ink-500 ring-1 ring-line"
          >
            {{ permLabel(p) }}
          </span>
          <span v-if="!role.is_super && role.perms.length > 5" class="text-[10.5px] text-ink-300">
            +{{ role.perms.length - 5 }}
          </span>
        </div>

        <div class="mt-3 flex items-center gap-1 border-t border-line pt-2.5">
          <el-button v-perm="'system:role'" link type="primary" size="small" :disabled="!!role.is_super" @click="openEditor(role)">
            编辑权限
          </el-button>
          <el-button
            v-perm="'system:role'"
            link
            size="small"
            class="ml-auto !text-[#F5483B]"
            :disabled="!!role.is_super"
            @click="remove(role)"
          >
            删除
          </el-button>
        </div>
      </article>
    </div>

    <el-drawer v-model="editorVisible" :title="editing ? `编辑角色 · ${editing.name}` : '新建角色'" size="560px" destroy-on-close>
      <div class="space-y-3">
        <div v-if="!editing" class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1.5 block text-[12px] text-ink-600">角色标识</label>
            <el-input v-model="form.code" placeholder="如 customer_service" maxlength="20" />
          </div>
          <div>
            <label class="mb-1.5 block text-[12px] text-ink-600">角色名称</label>
            <el-input v-model="form.name" placeholder="如 客服专员" maxlength="12" />
          </div>
        </div>
        <div v-else>
          <label class="mb-1.5 block text-[12px] text-ink-600">角色名称</label>
          <el-input v-model="form.name" maxlength="12" />
        </div>

        <div class="rounded-xl border border-line p-3">
          <div class="flex items-center justify-between">
            <p class="text-[12.5px] font-medium text-ink-900">权限清单</p>
            <div class="flex items-center gap-2 text-[11.5px]">
              <button class="text-brand-500 hover:text-brand-600" @click="selectAll">全选</button>
              <span class="text-ink-300">|</span>
              <button class="text-ink-400 hover:text-ink-600" @click="clearAll">清空</button>
            </div>
          </div>

          <div v-for="group in PERM_GROUPS" :key="group.title" class="mt-3">
            <div class="flex items-center justify-between">
              <p class="text-[11.5px] font-medium text-ink-400">{{ group.title }}</p>
              <button class="text-[11px] text-ink-300 hover:text-brand-500" @click="toggleGroup(group)">整组切换</button>
            </div>
            <el-checkbox-group v-model="form.perms" class="mt-1 grid grid-cols-2 gap-1">
              <el-checkbox v-for="p in group.perms" :key="p.code" :value="p.code" :label="p.label" class="!mr-0" />
            </el-checkbox-group>
          </div>
        </div>
        <p class="text-[11.5px] text-ink-400">已选 {{ form.perms.length }} 项权限；超管角色固定拥有全部权限，不可修改。</p>
      </div>

      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" :disabled="!!editing?.is_super" @click="save">保存</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { defineOptions, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { createRole, deleteRole, getRoles, updateRole, type RoleRow } from '@/api/system';

defineOptions({ name: 'SystemRoleView' });

const PERM_GROUPS = [
  { title: '概览', perms: [{ code: 'dashboard:view', label: '数据看板' }] },
  {
    title: '业务管理',
    perms: [
      { code: 'task:view', label: '任务查看' },
      { code: 'task:review', label: '任务审核' },
      { code: 'task:offline', label: '任务下架' },
      { code: 'task:finish', label: '强制完结' },
      { code: 'dispute:view', label: '纠纷查看' },
      { code: 'dispute:verdict', label: '纠纷判责' },
      { code: 'item:view', label: '闲置查看' },
      { code: 'item:offline', label: '闲置下架' },
      { code: 'item:delete', label: '闲置删除' },
    ],
  },
  {
    title: '用户与风控',
    perms: [
      { code: 'user:view', label: '用户查看' },
      { code: 'user:edit', label: '用户编辑' },
      { code: 'user:export', label: '用户导出' },
      { code: 'verify:view', label: '认证查看' },
      { code: 'verify:review', label: '认证审核' },
      { code: 'report:view', label: '举报查看' },
      { code: 'report:handle', label: '举报处理' },
    ],
  },
  {
    title: '资金',
    perms: [
      { code: 'finance:view', label: '资金查看' },
      { code: 'finance:withdraw', label: '提现审核' },
    ],
  },
  {
    title: '运营',
    perms: [
      { code: 'ops:view', label: '内容查看' },
      { code: 'ops:edit', label: '内容编辑' },
      { code: 'member:view', label: '会员查看' },
      { code: 'member:edit', label: '会员编辑' },
    ],
  },
  {
    title: '系统',
    perms: [
      { code: 'system:admin', label: '管理员管理' },
      { code: 'system:role', label: '角色权限' },
      { code: 'system:log', label: '操作日志' },
      { code: 'system:config', label: '参数配置' },
    ],
  },
];

const LABELS: Record<string, string> = {};
for (const g of PERM_GROUPS) for (const p of g.perms) LABELS[p.code] = p.label;
LABELS['*'] = '全部权限';

const roles = ref<RoleRow[]>([]);
const loading = ref(true);
const editorVisible = ref(false);
const editing = ref<RoleRow | null>(null);
const saving = ref(false);
const form = reactive<{ code: string; name: string; perms: string[] }>({ code: '', name: '', perms: [] });

function permLabel(code: string) {
  return LABELS[code] || code;
}

async function load() {
  loading.value = true;
  try {
    roles.value = await getRoles();
  } catch (e) {
    console.error('加载角色失败', e);
  } finally {
    loading.value = false;
  }
}

function openEditor(role: RoleRow | null) {
  editing.value = role;
  form.code = role?.code || '';
  form.name = role?.name || '';
  form.perms = role && !role.is_super ? [...role.perms] : [];
  editorVisible.value = true;
}

function toggleGroup(group: { perms: { code: string }[] }) {
  const codes = group.perms.map((p) => p.code);
  const allSelected = codes.every((c) => form.perms.includes(c));
  if (allSelected) form.perms = form.perms.filter((p) => !codes.includes(p));
  else form.perms = Array.from(new Set([...form.perms, ...codes]));
}

function selectAll() {
  form.perms = PERM_GROUPS.flatMap((g) => g.perms.map((p) => p.code));
}

function clearAll() {
  form.perms = [];
}

async function save() {
  if (!editing.value) {
    if (!/^[a-z0-9_]{2,20}$/.test(form.code)) return ElMessage.warning('角色标识需为 2-20 位小写字母、数字或下划线');
    if (!form.name.trim()) return ElMessage.warning('请填写角色名称');
  }
  if (!form.perms.length) return ElMessage.warning('请至少勾选一项权限');

  saving.value = true;
  try {
    if (editing.value) await updateRole(editing.value.code, { name: form.name.trim(), perms: form.perms });
    else await createRole({ code: form.code.trim(), name: form.name.trim(), perms: form.perms });
    ElMessage.success(editing.value ? '已保存' : '已创建');
    editorVisible.value = false;
    load();
  } catch (e) {
    console.error('保存角色失败', e);
  } finally {
    saving.value = false;
  }
}

async function remove(role: RoleRow) {
  try {
    await ElMessageBox.confirm(
      `删除角色「${role.name}」后不可恢复${role.adminCount ? `，该角色下还有 ${role.adminCount} 个管理员` : ''}，确认吗？`,
      '删除角色',
      { confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning' }
    );
    await deleteRole(role.code, '角色管理删除');
    ElMessage.success('已删除');
    load();
  } catch (e) {
    // 取消或失败
  }
}

onMounted(load);
</script>
