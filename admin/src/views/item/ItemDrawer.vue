<template>
  <DrawerShell v-model="visible" :title="item?.title || '商品详情'" :subtitle="subtitle" size="600px">
    <div v-if="loading" class="space-y-3">
      <div class="card h-[180px] p-4" />
      <div class="card h-[160px] p-4" />
    </div>

    <template v-else-if="item">
      <div v-if="images.length" class="grid grid-cols-3 gap-2">
        <el-image
          v-for="(img, index) in images"
          :key="img"
          :src="assetUrl(img)"
          :preview-src-list="images.map((i) => assetUrl(i))"
          :initial-index="index"
          fit="cover"
          class="h-32 w-full rounded-xl border border-line"
        />
      </div>
      <div v-else class="grid h-28 place-items-center rounded-xl bg-[#FAFAFA] text-[12px] text-ink-300">卖家未上传图片</div>

      <div class="card mt-3 p-4">
        <div class="flex flex-wrap items-center gap-2">
          <StatusTag type="item" :status="item.status" />
          <span class="rounded-md bg-[#FAFAFA] px-2 py-[3px] text-[11.5px] text-ink-600">{{ item.category }}</span>
          <span class="rounded-md bg-[#FAFAFA] px-2 py-[3px] text-[11.5px] text-ink-600">{{ conditionText }}</span>
          <span class="ml-auto text-[11px] text-ink-300">#{{ item.id }}</span>
        </div>

        <p class="mt-3 whitespace-pre-line text-[13px] leading-6 text-ink-700">{{ item.description || '卖家未填写描述' }}</p>

        <div class="mt-3 flex items-end gap-2">
          <span class="num text-[22px] font-semibold text-brand-500">¥{{ item.price.toFixed(2) }}</span>
          <span v-if="item.original_price > item.price" class="num text-[12px] text-ink-300 line-through">
            原价 ¥{{ item.original_price.toFixed(2) }}
          </span>
        </div>

        <div class="mt-3 grid grid-cols-2 gap-2 text-[12px] text-ink-400">
          <span>浏览：<b class="num text-ink-900">{{ item.views }}</b></span>
          <span>收藏：<b class="num text-ink-900">{{ favoriteCount }}</b></span>
          <span>发布：<b class="num text-ink-900">{{ formatDateTime(item.created_at) }}</b></span>
          <span>卖家校区：<b class="text-ink-900">{{ item.seller_campus || '主校区' }}</b></span>
        </div>
      </div>

      <div v-if="item.status === 2" class="mt-3 rounded-xl border border-[#FFE0A3] bg-[#FFF9E8] p-3.5">
        <p class="text-[12.5px] font-medium text-[#8A6100]">平台下架信息</p>
        <p class="mt-1 text-[12px] leading-5 text-[#9A7418]">原因：{{ item.offline_reason || '未填写' }}</p>
        <p class="mt-0.5 text-[11.5px] text-[#9A7418]">操作时间：{{ formatDateTime(item.offline_at) }}</p>
      </div>

      <div class="card mt-3 p-4">
        <div class="flex items-center justify-between">
          <p class="text-[13px] font-semibold text-ink-900">卖家</p>
          <span class="text-[11.5px] text-ink-400">信用分 {{ item.seller_credit }}</span>
        </div>
        <div class="mt-2 flex items-center gap-3">
          <UserCell :name="item.seller_name" :avatar="item.seller_avatar" :student-no="item.seller_no" sub="校园卖家" />
          <el-button size="small" class="ml-auto" @click="goUser">查看用户</el-button>
        </div>
      </div>

      <div class="card mt-3 p-4">
        <div class="flex items-center justify-between">
          <p class="text-[13px] font-semibold text-ink-900">关联举报</p>
          <span class="text-[11px] text-ink-400">共 {{ reports.length }} 条</span>
        </div>
        <div v-if="!reports.length" class="py-4 text-center text-[12px] text-ink-300">暂无举报记录</div>
        <div v-else class="mt-2 space-y-1.5">
          <div v-for="r in reports" :key="r.id" class="flex items-center justify-between rounded-lg border border-line px-3 py-2">
            <div class="min-w-0">
              <p class="truncate text-[12px] text-ink-700">{{ r.snapshot }}</p>
              <p class="mt-0.5 text-[11px] text-ink-400">#{{ r.id }} · {{ formatDateTime(r.created_at) }}</p>
            </div>
            <StatusTag type="report" :status="r.status" />
          </div>
        </div>
      </div>
    </template>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button v-if="item" type="primary" plain @click="goUser">查看卖家</el-button>
    </template>
  </DrawerShell>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import DrawerShell from '@/components/DrawerShell.vue';
import StatusTag from '@/components/StatusTag.vue';
import UserCell from '@/components/UserCell.vue';
import { getItem, type ItemRow } from '@/api/items';
import { assetUrl, formatDateTime } from '@/utils/format';

const props = defineProps<{ itemId: number | null }>();
const visible = defineModel<boolean>({ default: false });
defineEmits<{ (e: 'changed'): void }>();
const router = useRouter();

const item = ref<(ItemRow & Record<string, any>) | null>(null);
const favoriteCount = ref(0);
const reports = ref<any[]>([]);
const loading = ref(false);

const CONDITION = ['', '全新', '几乎全新', '轻微使用痕迹', '明显使用痕迹'];
const images = computed(() => (item.value?.images || []).filter(Boolean));
const conditionText = computed(() => CONDITION[Number(item.value?.condition_level)] || '未标注');
const subtitle = computed(() => (item.value ? `${item.value.category} · 发布于 ${formatDateTime(item.value.created_at)}` : ''));

async function load() {
  if (!props.itemId) return;
  loading.value = true;
  try {
    const data = await getItem(props.itemId);
    item.value = data.item as any;
    favoriteCount.value = data.favoriteCount;
    reports.value = data.reports;
  } catch (e) {
    console.error('加载商品详情失败', e);
  } finally {
    loading.value = false;
  }
}

watch(visible, (v) => {
  if (v) load();
});

function goUser() {
  if (!item.value) return;
  visible.value = false;
  router.push({ path: '/user', query: { userId: String(item.value.user_id) } });
}
</script>
