<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">成长会员</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">配置等级门槛与权益，成长值随完成委托自动累积</p>
      </div>
      <span class="text-[12px] text-ink-400">会员总数 <b class="num text-ink-600">{{ stats?.total ?? 0 }}</b></span>
    </div>

    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div class="card p-4">
        <p class="text-[12px] text-ink-400">会员总数</p>
        <p class="mt-1.5 num text-[22px] font-semibold text-ink-900">{{ stats?.total ?? 0 }}</p>
        <p class="mt-1 text-[11px] text-ink-300">近 30 天新增 {{ stats?.recentNew ?? 0 }} 人</p>
      </div>
      <div class="card p-4">
        <p class="text-[12px] text-ink-400">平均成长值</p>
        <p class="mt-1.5 num text-[22px] font-semibold text-ink-900">{{ stats?.growth.avg ?? 0 }}</p>
        <p class="mt-1 text-[11px] text-ink-300">累计成长值 {{ stats?.growth.sum ?? 0 }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[12px] text-ink-400">最高成长值</p>
        <p class="mt-1.5 num text-[22px] font-semibold text-ink-900">{{ stats?.growth.max ?? 0 }}</p>
        <p class="mt-1 text-[11px] text-ink-300">成长值决定会员等级</p>
      </div>
      <div class="card p-4">
        <p class="text-[12px] text-ink-400">金牌会员占比</p>
        <p class="mt-1.5 num text-[22px] font-semibold text-ink-900">{{ goldRatio }}%</p>
        <p class="mt-1 text-[11px] text-ink-300">高价值用户运营重点</p>
      </div>
    </div>

    <div v-if="loading" class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div v-for="i in 3" :key="i" class="card h-[240px] p-4" />
    </div>

    <div v-else class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <section
        v-for="level in levels"
        :key="level.level"
        class="card overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(31,35,41,.08)]"
      >
        <div class="h-1" :class="LEVEL_BAR[level.level] || 'bg-brand-400'" />
        <div class="p-4">
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-2.5">
              <span class="grid h-11 w-11 place-items-center rounded-xl bg-[#FAFAFA] text-[22px]">{{ level.icon }}</span>
              <div>
                <p class="text-[14px] font-semibold text-ink-900">{{ level.name }}</p>
                <p class="mt-0.5 text-[11px] text-ink-400">Lv.{{ level.level }} · 成长值 ≥ {{ level.min_growth }}</p>
              </div>
            </div>
            <el-button v-perm="'member:edit'" link type="primary" size="small" @click="openEditor(level)">编辑</el-button>
          </div>

          <div class="mt-3 flex items-center gap-3 rounded-lg bg-[#FAFAFA] px-3 py-2">
            <div class="flex-1">
              <p class="text-[11px] text-ink-400">等级人数</p>
              <p class="num text-[15px] font-semibold text-ink-900">{{ level.count }} 人</p>
            </div>
            <div class="h-8 w-px bg-line" />
            <div class="flex-1">
              <p class="text-[11px] text-ink-400">占比</p>
              <p class="num text-[15px] font-semibold text-ink-900">{{ level.ratio }}%</p>
            </div>
            <div class="h-8 w-px bg-line" />
            <div class="flex-1">
              <p class="text-[11px] text-ink-400">折扣</p>
              <p class="num text-[15px] font-semibold text-ink-900">{{ discountText(level.discount) }}</p>
            </div>
          </div>

          <div class="mt-3">
            <p class="text-[11.5px] text-ink-400">会员权益</p>
            <ul class="mt-1.5 space-y-1">
              <li v-for="perk in level.perks" :key="perk" class="flex items-start gap-1.5 text-[12px] text-ink-700">
                <span class="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                {{ perk }}
              </li>
              <li v-if="!level.perks.length" class="text-[12px] text-ink-300">尚未配置权益</li>
            </ul>
          </div>

          <div class="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-ink-300">
            <span>{{ level.status ? '已启用' : '已停用' }}</span>
            <span>门槛差 {{ levelGap(level.level) }} 成长值</span>
          </div>
        </div>
      </section>
    </div>

    <section class="card mt-4 p-4">
      <div class="flex items-center justify-between">
        <h3 class="text-[14px] font-semibold text-ink-900">成长值 Top 10</h3>
        <span class="text-[11px] text-ink-400">用于识别高价值用户与潜在校园大使</span>
      </div>
      <div v-if="!stats?.top.length" class="py-6 text-center text-[12px] text-ink-300">暂无数据</div>
      <div v-else class="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
        <div
          v-for="(u, index) in stats.top"
          :key="u.id"
          class="flex items-center gap-3 rounded-lg border border-line px-3 py-2"
        >
          <span class="num w-5 text-[12px] font-medium" :class="index < 3 ? 'text-brand-500' : 'text-ink-300'">{{ index + 1 }}</span>
          <UserCell :name="u.nickname" :avatar="u.avatar" :student-no="''" :sub="`信用分 ${u.credit_score}`" />
          <div class="ml-auto flex items-center gap-2">
            <StatusTag type="member" :status="u.member_level" />
            <span class="num text-[13px] font-semibold text-ink-900">{{ u.growth }}</span>
          </div>
        </div>
      </div>
    </section>

    <el-dialog v-model="editorVisible" :title="`编辑 ${editing?.name || ''}`" width="520px" destroy-on-close>
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1.5 block text-[12px] text-ink-600">等级名称</label>
            <el-input v-model="form.name" maxlength="12" />
          </div>
          <div>
            <label class="mb-1.5 block text-[12px] text-ink-600">成长值门槛</label>
            <el-input-number v-model="form.min_growth" :min="0" :max="100000" :step="50" controls-position="right" class="!w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1.5 block text-[12px] text-ink-600">会员折扣（0.5–1）</label>
            <el-input-number v-model="form.discount" :min="0.5" :max="1" :step="0.01" :precision="2" controls-position="right" class="!w-full" />
          </div>
          <div>
            <label class="mb-1.5 block text-[12px] text-ink-600">状态</label>
            <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
          </div>
        </div>
        <div>
          <label class="mb-1.5 block text-[12px] text-ink-600">会员权益（一行一条）</label>
          <el-input v-model="perksText" type="textarea" :rows="4" placeholder="任务优先展示&#10;提现手续费 8 折" />
        </div>
      </div>
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, defineOptions, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import UserCell from '@/components/UserCell.vue';
import StatusTag from '@/components/StatusTag.vue';
import { getMemberStats, updateMemberLevel, type MemberLevel } from '@/api/ops';

defineOptions({ name: 'OpsMemberView' });

const LEVEL_BAR: Record<number, string> = {
  0: 'bg-[#C9CDD4]',
  1: 'bg-gradient-to-r from-[#B7C0CC] to-[#8E9AAB]',
  2: 'bg-gradient-to-r from-[#FFD98A] to-[#FFB800]',
};

const stats = ref<Awaited<ReturnType<typeof getMemberStats>> | null>(null);
const loading = ref(true);
const editorVisible = ref(false);
const editing = ref<(MemberLevel & { count: number; ratio: number }) | null>(null);
const saving = ref(false);
const perksText = ref('');
const form = reactive({ name: '', min_growth: 0, discount: 1, status: 1 });

const levels = computed(() => stats.value?.levels || []);
const goldRatio = computed(() => {
  const gold = levels.value.find((l) => l.level === 2);
  return gold ? gold.ratio : 0;
});

function levelGap(level: number) {
  const current = levels.value.find((l) => l.level === level);
  const next = levels.value.find((l) => l.level === level + 1);
  if (!current || !next) return '—';
  return next.min_growth - current.min_growth;
}

function discountText(discount: number) {
  return discount >= 1 ? '无折扣' : `${(discount * 10).toFixed(1)} 折`;
}

async function load() {
  loading.value = true;
  try {
    stats.value = await getMemberStats();
  } catch (e) {
    console.error('加载会员数据失败', e);
  } finally {
    loading.value = false;
  }
}

function openEditor(level: MemberLevel & { count: number; ratio: number }) {
  editing.value = level;
  form.name = level.name;
  form.min_growth = level.min_growth;
  form.discount = level.discount;
  form.status = level.status;
  perksText.value = level.perks.join('\n');
  editorVisible.value = true;
}

async function save() {
  if (!editing.value) return;
  if (!form.name.trim()) return ElMessage.warning('请填写等级名称');
  const perks = perksText.value.split('\n').map((p) => p.trim()).filter(Boolean);
  saving.value = true;
  try {
    await updateMemberLevel(editing.value.level, {
      name: form.name.trim(),
      min_growth: form.min_growth,
      discount: form.discount,
      status: form.status,
      perks,
    });
    ElMessage.success('已保存');
    editorVisible.value = false;
    load();
  } catch (e) {
    console.error('保存会员等级失败', e);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>
