// ============================================================
// 分类元数据：emoji + 浅色底 + 查询值
// value 保持与数据库一致（老数据也能筛出来），label 只用于展示
// tint 对应 wxss 里的 .tint-* 浅色底，深色模式自动跟随变量
// ============================================================

export interface ICategoryMeta {
  key: string
  label: string
  value: string
  emoji: string
  tint: string
}

/** 任务广场分类 */
export const TASK_CATEGORIES: ICategoryMeta[] = [
  { key: 'all', label: '全部', value: '', emoji: '🌈', tint: 'orange' },
  { key: 'express', label: '取快递', value: '取快递', emoji: '📦', tint: 'lemon' },
  { key: 'buy', label: '代买', value: '代买', emoji: '🧋', tint: 'mint' },
  { key: 'print', label: '打印', value: '打印', emoji: '🖨️', tint: 'blue' },
  { key: 'errand', label: '跑腿', value: '跑腿', emoji: '🏃', tint: 'pink' },
  { key: 'borrow', label: '借物', value: '借还', emoji: '🎒', tint: 'lilac' },
  { key: 'game', label: '代练', value: '代练', emoji: '🎮', tint: 'mint' },
]

/** 闲置市场分类 */
export const ITEM_CATEGORIES: ICategoryMeta[] = [
  { key: 'all', label: '全部', value: '', emoji: '✨', tint: 'orange' },
  { key: 'book', label: '教材书籍', value: '教材书籍', emoji: '📚', tint: 'lemon' },
  { key: 'digital', label: '数码电子', value: '数码电子', emoji: '📱', tint: 'blue' },
  { key: 'life', label: '生活用品', value: '生活用品', emoji: '🧴', tint: 'mint' },
  { key: 'sport', label: '运动出行', value: '运动户外', emoji: '🚲', tint: 'pink' },
  { key: 'toy', label: '玩具周边', value: '玩具周边', emoji: '🎮', tint: 'lilac' },
  { key: 'fashion', label: '服饰美妆', value: '服饰鞋包', emoji: '👗', tint: 'lemon' },
]

/** 根据任务的 tags 字段推断分类（取第一个命中项） */
export function categoryOfTask(tags?: string): ICategoryMeta {
  const list = (tags || '').split(',').filter(Boolean)
  for (const c of TASK_CATEGORIES) {
    if (c.value && list.indexOf(c.value) >= 0) return c
  }
  // 标签没命中时按关键字兜底
  const text = list.join(',')
  if (/快递|驿站|取件/.test(text)) return TASK_CATEGORIES[1]
  if (/奶茶|买|food|饭/.test(text)) return TASK_CATEGORIES[2]
  if (/打印|资料|复印/.test(text)) return TASK_CATEGORIES[3]
  if (/跑|送|带/.test(text)) return TASK_CATEGORIES[4]
  return TASK_CATEGORIES[0]
}

/** 按查询值查分类（用于闲置按 category 回显） */
export function categoryOfValue(list: ICategoryMeta[], value: string): ICategoryMeta {
  return list.find(c => c.value === value) || list[0]
}

/** 成色：文案 + 浅色底 */
export function conditionMeta(level: number, custom?: string): { label: string; tint: string } {
  const map: Record<number, { label: string; tint: string }> = {
    1: { label: '全新', tint: 'mint' },
    2: { label: '几乎全新', tint: 'mint' },
    3: { label: '轻微使用', tint: 'blue' },
    4: { label: '明显使用', tint: 'gray' },
  }
  if (Number(level) === 0) return { label: custom || '自定义', tint: 'blue' }
  return map[Number(level)] || { label: '轻微使用', tint: 'blue' }
}
