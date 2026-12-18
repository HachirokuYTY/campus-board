<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">参数配置</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">平台级运行参数，保存后对 C 端与后台同时生效</p>
      </div>
      <div class="flex items-center gap-2">
        <el-button :disabled="!dirtyCount" @click="resetAll">撤销修改</el-button>
        <el-button v-perm="'system:config'" type="primary" :loading="saving" :disabled="!dirtyCount" @click="save">
          保存{{ dirtyCount ? `（${dirtyCount} 项）` : '' }}
        </el-button>
      </div>
    </div>

    <div v-if="loading" class="space-y-4">
      <div v-for="i in 3" :key="i" class="card h-[200px] p-4" />
    </div>

    <div v-else class="space-y-4">
      <section v-for="group in groups" :key="group.group" class="card p-4">
        <header class="flex items-center justify-between border-b border-line pb-2.5">
          <div class="flex items-center gap-2">
            <span class="text-[14px]">{{ GROUP_ICON[group.group] || '⚙️' }}</span>
            <h3 class="text-[14px] font-semibold text-ink-900">{{ GROUP_NAME[group.group] || group.group }}</h3>
          </div>
          <span class="text-[11px] text-ink-400">{{ group.items.length }} 项</span>
        </header>

        <div class="mt-3 space-y-3">
          <div
            v-for="item in group.items"
            :key="item.cfg_key"
            class="grid grid-cols-1 items-start gap-2 rounded-lg px-1 py-1.5 transition-colors md:grid-cols-[220px_minmax(0,1fr)]"
            :class="isDirty(item) ? 'bg-[#FFFBF7]' : ''"
          >
            <div>
              <p class="text-[12.5px] text-ink-900">
                {{ item.label }}
                <span v-if="isDirty(item)" class="ml-1 rounded bg-brand-50 px-1 py-0.5 text-[10px] text-brand-600">已修改</span>
              </p>
              <p class="mt-0.5 num text-[10.5px] text-ink-300">{{ item.cfg_key }}</p>
            </div>
            <div>
              <el-switch
                v-if="item.type === 'switch'"
                v-model="item.value"
                active-value="1"
                inactive-value="0"
                active-text="开启"
                inactive-text="关闭"
              />
              <el-input v-else-if="item.type === 'number'" v-model="item.value" class="!w-[200px]">
                <template #append>数值</template>
              </el-input>
              <el-input v-else-if="item.type === 'textarea'" v-model="item.value" type="textarea" :rows="2" />
              <el-input v-else v-model="item.value" />
              <p v-if="item.remark" class="mt-1 text-[11px] leading-4 text-ink-400">{{ item.remark }}</p>
            </div>
          </div>
        </div>
      </section>

      <div class="rounded-xl border border-dashed border-brand-200 bg-brand-50/40 p-3.5 text-[12px] leading-5 text-ink-600">
        <p class="font-medium text-ink-900">参数说明</p>
        <p class="mt-1">· 任务与资金参数由后端接口实时读取，保存即生效，无需重启服务。</p>
        <p>· 多标签页开关属于本地偏好，后台顶栏「设置」中的开关优先级更高。</p>
        <p>· 每次保存都会写入操作日志，可在「操作日志」中按模块「系统管理」追溯。</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineOptions, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { getConfigs, saveConfigs, type ConfigItem } from '@/api/system';

defineOptions({ name: 'SystemConfigView' });

const GROUP_NAME: Record<string, string> = {
  basic: '基础信息',
  task: '任务规则',
  finance: '资金规则',
  report: '举报风控',
  ops: '运营设置',
};
const GROUP_ICON: Record<string, string> = {
  basic: '🏫',
  task: '📋',
  finance: '💰',
  report: '🚩',
  ops: '✨',
};

const GROUP_ORDER = ['basic', 'task', 'finance', 'report', 'ops'];

const groups = ref<{ group: string; items: ConfigItem[] }[]>([]);
const snapshot = ref<Record<string, string>>({});
const loading = ref(true);
const saving = ref(false);

const dirtyCount = computed(() =>
  groups.value.reduce((sum, g) => sum + g.items.filter((i) => snapshot.value[i.cfg_key] !== i.value).length, 0)
);

function isDirty(item: ConfigItem) {
  return snapshot.value[item.cfg_key] !== item.value;
}

async function load() {
  loading.value = true;
  try {
    const res = await getConfigs();
    groups.value = [...res.groups]
      .sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group))
      .map((g) => ({ group: g.group, items: [...g.items] }));
    const snap: Record<string, string> = {};
    for (const g of groups.value) for (const i of g.items) snap[i.cfg_key] = i.value ?? '';
    snapshot.value = snap;
  } catch (e) {
    console.error('加载参数失败', e);
  } finally {
    loading.value = false;
  }
}

function resetAll() {
  for (const g of groups.value) {
    for (const i of g.items) i.value = snapshot.value[i.cfg_key] ?? '';
  }
  ElMessage.info('已撤销未保存的修改');
}

async function save() {
  const items: { cfg_key: string; value: string }[] = [];
  for (const g of groups.value) {
    for (const i of g.items) if (isDirty(i)) items.push({ cfg_key: i.cfg_key, value: String(i.value ?? '') });
  }
  if (!items.length) return;

  saving.value = true;
  try {
    await saveConfigs(items);
    ElMessage.success(`已保存 ${items.length} 项参数`);
    await load();
  } catch (e) {
    console.error('保存参数失败', e);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>
