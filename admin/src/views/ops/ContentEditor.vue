<template>
  <el-dialog v-model="visible" :title="source ? '编辑内容' : '新建内容'" width="600px" destroy-on-close>
    <div class="space-y-3">
      <div>
        <label class="mb-1.5 block text-[12px] text-ink-600">内容类型</label>
        <el-radio-group v-model="form.type">
          <el-radio-button value="banner">轮播图</el-radio-button>
          <el-radio-button value="notice">公告</el-radio-button>
        </el-radio-group>
      </div>

      <div>
        <label class="mb-1.5 block text-[12px] text-ink-600">标题 <span class="text-[#F5483B]">*</span></label>
        <el-input v-model="form.title" maxlength="60" show-word-limit placeholder="例如：考试周代取快递专场" />
      </div>

      <div>
        <label class="mb-1.5 block text-[12px] text-ink-600">
          封面图 {{ form.type === 'banner' ? '（轮播必填）' : '（可选）' }}
        </label>
        <el-input v-model="form.cover" placeholder="/uploads/xxx.jpg 或 https://..." />
        <div v-if="form.cover" class="mt-2 flex items-center gap-2">
          <img :src="assetUrl(form.cover)" alt="" class="h-16 w-28 rounded-lg border border-line object-cover" />
          <span class="text-[11px] text-ink-400">建议尺寸 750×320，控制在 200KB 内</span>
        </div>
      </div>

      <div v-if="form.type === 'banner'">
        <label class="mb-1.5 block text-[12px] text-ink-600">跳转路径</label>
        <el-input v-model="form.link" placeholder="/pages/task/list" />
      </div>

      <div>
        <label class="mb-1.5 block text-[12px] text-ink-600">{{ form.type === 'banner' ? '副标题 / 说明' : '公告正文' }}</label>
        <el-input
          v-model="form.content"
          type="textarea"
          :rows="form.type === 'banner' ? 2 : 5"
          maxlength="500"
          show-word-limit
          placeholder="展示在小程序端的正文内容"
        />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="mb-1.5 block text-[12px] text-ink-600">排序（越大越靠前）</label>
          <el-input-number v-model="form.sort" :min="0" :max="999" controls-position="right" class="!w-full" />
        </div>
        <div>
          <label class="mb-1.5 block text-[12px] text-ink-600">发布状态</label>
          <el-select v-model="form.status" class="!w-full">
            <el-option label="草稿" :value="0" />
            <el-option label="立即发布" :value="1" />
            <el-option label="已下线" :value="2" />
          </el-select>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="mb-1.5 block text-[12px] text-ink-600">开始时间（可选）</label>
          <el-date-picker v-model="form.start_at" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="立即生效" class="!w-full" />
        </div>
        <div>
          <label class="mb-1.5 block text-[12px] text-ink-600">结束时间（可选）</label>
          <el-date-picker v-model="form.end_at" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="长期有效" class="!w-full" />
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { createContent, updateContent, type ContentRow } from '@/api/ops';
import { assetUrl } from '@/utils/format';

const props = defineProps<{ source: ContentRow | null }>();
const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{ (e: 'saved'): void }>();

const saving = ref(false);
const form = reactive({
  type: 'banner' as 'banner' | 'notice',
  title: '',
  cover: '',
  link: '',
  content: '',
  sort: 0,
  status: 0,
  start_at: '' as string | null,
  end_at: '' as string | null,
});

watch(visible, (v) => {
  if (!v) return;
  const s = props.source;
  form.type = (s?.type as 'banner' | 'notice') || 'banner';
  form.title = s?.title || '';
  form.cover = s?.cover || '';
  form.link = s?.link || '';
  form.content = s?.content || '';
  form.sort = s?.sort ?? 0;
  form.status = s?.status ?? 0;
  form.start_at = s?.start_at || null;
  form.end_at = s?.end_at || null;
});

async function submit() {
  if (!form.title.trim()) return ElMessage.warning('请填写标题');
  if (form.type === 'banner' && !form.cover.trim()) return ElMessage.warning('轮播图需要填写封面图地址');

  saving.value = true;
  try {
    const payload = {
      type: form.type,
      title: form.title.trim(),
      cover: form.cover.trim(),
      link: form.link.trim(),
      content: form.content,
      sort: form.sort,
      status: form.status,
      start_at: form.start_at || undefined,
      end_at: form.end_at || undefined,
    };
    if (props.source) await updateContent(props.source.id, payload);
    else await createContent(payload);
    ElMessage.success(props.source ? '已保存' : '已创建');
    visible.value = false;
    emit('saved');
  } catch (e) {
    console.error('保存内容失败', e);
  } finally {
    saving.value = false;
  }
}
</script>
