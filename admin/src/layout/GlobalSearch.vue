<template>
  <div v-click-outside="close" class="relative">
    <div
      class="flex h-9 items-center gap-2 rounded-full border bg-[#F7F8FA] px-3.5 transition-all"
      :class="open ? 'border-brand-300 bg-white ring-4 ring-brand-50' : 'border-transparent hover:bg-[#F2F3F5]'"
    >
      <Search :size="15" class="shrink-0 text-ink-400" />
      <input
        v-model="keyword"
        type="text"
        placeholder="搜索用户 / 任务 / 订单号"
        class="h-full w-full border-0 bg-transparent text-[13px] text-ink-900 outline-none placeholder:text-ink-300"
        @focus="open = true"
        @keydown.enter="goFirst"
        @keydown.esc="close"
      />
      <kbd v-if="!keyword" class="hidden shrink-0 rounded border border-line bg-white px-1.5 py-0.5 text-[10px] text-ink-300 lg:block">
        Enter
      </kbd>
      <button v-else class="shrink-0 text-ink-300 hover:text-ink-600" @click="clear">
        <X :size="14" />
      </button>
    </div>

    <div
      v-if="open && keyword.trim()"
      class="absolute left-0 right-0 top-11 z-40 max-h-[420px] overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-[0_12px_32px_rgba(31,35,41,.14)]"
    >
      <div v-if="loading" class="px-3 py-6 text-center text-[12px] text-ink-400">正在搜索…</div>
      <div v-else-if="!groups.length" class="px-3 py-8 text-center">
        <p class="text-[13px] text-ink-600">没有找到「{{ keyword }}」相关内容</p>
        <p class="mt-1 text-[12px] text-ink-400">试试用户昵称、任务标题或订单号</p>
      </div>
      <div v-for="group in groups" :key="group.key" class="mb-1 last:mb-0">
        <p class="px-2.5 py-1.5 text-[11px] font-medium tracking-wide text-ink-400">{{ group.label }}</p>
        <button
          v-for="item in group.items"
          :key="group.key + item.id"
          class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-brand-50"
          @click="jump(item.path)"
        >
          <span class="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#F2F3F5] text-[12px] text-ink-600">
            {{ group.key === 'user' ? '用' : group.key === 'task' ? '单' : '订' }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[13px] text-ink-900">
              <template v-for="(part, i) in parts(item.title)" :key="i">
                <mark v-if="part.hit" class="bg-transparent font-medium text-brand-500">{{ part.text }}</mark>
                <span v-else>{{ part.text }}</span>
              </template>
            </span>
            <span class="mt-0.5 block truncate text-[11.5px] text-ink-400">{{ item.desc }}</span>
          </span>
          <CornerDownLeft :size="13" class="shrink-0 text-ink-300" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ClickOutside as vClickOutside } from 'element-plus';
import { CornerDownLeft, Search, X } from 'lucide-vue-next';
import { globalSearch, type SearchGroup } from '@/api/search';

const router = useRouter();
const keyword = ref('');
const groups = ref<SearchGroup[]>([]);
const open = ref(false);
const loading = ref(false);
let timer: number | undefined;

watch(keyword, (value) => {
  window.clearTimeout(timer);
  const text = value.trim();
  if (!text) {
    groups.value = [];
    return;
  }
  loading.value = true;
  timer = window.setTimeout(async () => {
    try {
      const res = await globalSearch(text);
      groups.value = res.groups || [];
    } catch (e) {
      console.error('全局搜索失败', e);
      groups.value = [];
    } finally {
      loading.value = false;
    }
  }, 250);
});

onBeforeUnmount(() => window.clearTimeout(timer));

function close() {
  open.value = false;
}

function clear() {
  keyword.value = '';
  groups.value = [];
}

function jump(path: string) {
  open.value = false;
  router.push(path);
}

function goFirst() {
  const first = groups.value[0]?.items[0];
  if (first) jump(first.path);
}

function parts(text: string) {
  const kw = keyword.value.trim();
  if (!kw) return [{ text, hit: false }];
  const index = text.toLowerCase().indexOf(kw.toLowerCase());
  if (index < 0) return [{ text, hit: false }];
  return [
    { text: text.slice(0, index), hit: false },
    { text: text.slice(index, index + kw.length), hit: true },
    { text: text.slice(index + kw.length), hit: false },
  ].filter((p) => p.text);
}
</script>
