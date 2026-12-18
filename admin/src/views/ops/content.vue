<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">内容运营</h1>
        <p class="mt-1 text-[12.5px] text-ink-400">维护小程序首页轮播与公告，发布后立即生效</p>
      </div>
      <div class="flex items-center gap-2">
        <div class="flex items-center gap-1 rounded-lg bg-white p-1 shadow-card">
          <button
            v-for="t in typeTabs"
            :key="t.value"
            class="rounded-md px-3 py-1.5 text-[12.5px] transition-colors"
            :class="type === t.value ? 'bg-brand-50 font-medium text-brand-600' : 'text-ink-600 hover:bg-[#FAFAFA]'"
            @click="changeType(t.value)"
          >
            {{ t.label }}
          </button>
        </div>
        <el-button v-perm="'ops:edit'" type="primary" @click="openEditor(null)">新建内容</el-button>
      </div>
    </div>

    <FilterBar>
      <el-input v-model="keyword" placeholder="按标题搜索" clearable class="!w-[240px]">
        <template #prefix><Search :size="14" class="text-ink-300" /></template>
      </el-input>
      <el-select v-model="status" placeholder="发布状态" clearable class="!w-[130px]">
        <el-option label="草稿" :value="0" />
        <el-option label="已发布" :value="1" />
        <el-option label="已下线" :value="2" />
      </el-select>
      <el-button @click="reset">重置</el-button>
      <template #more>
        <span class="text-[11.5px] text-ink-300">轮播建议 3-5 条，公告按排序值从大到小展示；已过期的内容会自动停止展示</span>
      </template>
    </FilterBar>

    <div v-if="loading" class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="i in 6" :key="i" class="card h-[200px] p-4">
        <div class="skeleton-bar h-4 w-1/2 rounded" />
        <div class="skeleton-bar mt-3 h-16 w-full rounded-lg" />
      </div>
    </div>

    <div v-else-if="!list.length" class="card">
      <EmptyState title="还没有内容" description="点击右上角新建轮播或公告" emoji="📣" />
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="row in list" :key="row.id" class="card group overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(31,35,41,.08)]">
        <div class="relative h-[116px] bg-gradient-to-br from-brand-100 to-[#FFE7D6]">
          <img v-if="row.cover" :src="assetUrl(row.cover)" alt="" class="h-full w-full object-cover" />
          <div v-else class="grid h-full place-items-center">
            <span class="text-[13px] font-medium tracking-wide text-brand-500/70">
              {{ row.type === 'banner' ? '轮播封面待上传' : '公告 · 无封面' }}
            </span>
          </div>
          <span class="absolute left-2 top-2 rounded bg-black/45 px-1.5 py-0.5 text-[10.5px] text-white">
            {{ row.type_text }}
          </span>
          <span class="absolute right-2 top-2"><StatusTag type="content" :status="row.status" /></span>
        </div>

        <div class="p-3.5">
          <p class="line-clamp-1 text-[13px] font-medium text-ink-900">{{ row.title }}</p>
          <p class="mt-1 line-clamp-2 min-h-[32px] text-[11.5px] leading-4 text-ink-400">{{ row.content || '未填写正文' }}</p>
          <div class="mt-2 flex items-center justify-between text-[11px] text-ink-300">
            <span>排序 {{ row.sort }}</span>
            <span>{{ formatDateTime(row.created_at).slice(5) }}</span>
          </div>

          <div class="mt-3 flex items-center gap-1 border-t border-line pt-2.5">
            <el-button link type="primary" size="small" @click="openEditor(row)">编辑</el-button>
            <el-button
              v-if="row.status !== 1"
              v-perm="'ops:edit'"
              link
              size="small"
              class="!text-[#3ECFA0]"
              @click="changeStatus(row, 1)"
            >
              发布
            </el-button>
            <el-button
              v-else
              v-perm="'ops:edit'"
              link
              size="small"
              @click="changeStatus(row, 2)"
            >
              下线
            </el-button>
            <el-button v-perm="'ops:edit'" link size="small" class="ml-auto !text-[#F5483B]" @click="openDelete(row)">
              删除
            </el-button>
          </div>
        </div>
      </article>
    </div>

    <div v-if="list.length" class="mt-4 flex justify-end">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="size"
        :total="total"
        :page-sizes="[12, 24, 48]"
        layout="sizes, prev, pager, next, total"
        background
      />
    </div>

    <ContentEditor v-model="editorVisible" :source="editing" @saved="load" />

    <ConfirmModal
      v-model="deleteVisible"
      title="删除内容"
      description="删除后小程序端将立即不可见，且无法恢复。"
      :templates="['内容过期，无需保留', '重复发布，保留新版', '素材有误需重做']"
      reason-label="删除原因"
      confirm-text="确认删除"
      :loading="submitting"
      @confirm="submitDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { defineOptions, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from 'lucide-vue-next';
import FilterBar from '@/components/FilterBar.vue';
import EmptyState from '@/components/EmptyState.vue';
import StatusTag from '@/components/StatusTag.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import ContentEditor from './ContentEditor.vue';
import { deleteContent, getContents, setContentStatus, type ContentRow } from '@/api/ops';
import { assetUrl, formatDateTime } from '@/utils/format';

defineOptions({ name: 'OpsContentView' });

const typeTabs = [
  { label: '全部', value: '' },
  { label: '轮播图', value: 'banner' },
  { label: '公告', value: 'notice' },
];

const type = ref('');
const keyword = ref('');
const status = ref<number | string>('');
const list = ref<ContentRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(12);
const loading = ref(true);
const editorVisible = ref(false);
const editing = ref<ContentRow | null>(null);
const deleteVisible = ref(false);
const deleteRow = ref<ContentRow | null>(null);
const submitting = ref(false);

let timer: number | undefined;
watch([keyword, status], () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    page.value = 1;
    load();
  }, 300);
});
watch([page, size], () => load());

async function load() {
  loading.value = true;
  try {
    const res = await getContents({ type: type.value, status: status.value, keyword: keyword.value.trim(), page: page.value, size: size.value });
    list.value = res.list;
    total.value = res.total;
  } catch (e) {
    console.error('加载内容失败', e);
  } finally {
    loading.value = false;
  }
}

function changeType(value: string) {
  type.value = value;
  page.value = 1;
  load();
}

function reset() {
  keyword.value = '';
  status.value = '';
  page.value = 1;
  load();
}

function openEditor(row: ContentRow | null) {
  editing.value = row;
  editorVisible.value = true;
}

async function changeStatus(row: ContentRow, next: number) {
  try {
    await setContentStatus(row.id, next);
    ElMessage.success(next === 1 ? '已发布' : '已下线');
    load();
  } catch (e) {
    console.error('状态更新失败', e);
  }
}

function openDelete(row: ContentRow) {
  deleteRow.value = row;
  deleteVisible.value = true;
}

async function submitDelete({ reason }: { reason: string }) {
  if (!deleteRow.value) return;
  submitting.value = true;
  try {
    await deleteContent(deleteRow.value.id, reason);
    ElMessage.success('已删除');
    deleteVisible.value = false;
    load();
  } catch (e) {
    console.error('删除失败', e);
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>
