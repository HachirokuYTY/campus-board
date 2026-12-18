export interface IStatusItem {
  text: string
  type: string
}

// 任务状态映射：数字 -> 文案 + 标签色类型
export const STATUS: Record<number, IStatusItem> = {
  0: { text: '待接单', type: 'blue' },
  1: { text: '已接单', type: 'blue' },
  2: { text: '进行中', type: 'blue' },
  3: { text: '待验收', type: 'amber' },
  4: { text: '已完成', type: 'green' },
  5: { text: '已取消', type: 'gray' },
}

// 时间格式化（兼容 iOS 的日期解析）
export function formatTime(str?: string): string {
  if (!str) return ''
  const d = new Date(str.replace(/-/g, '/'))
  const diff = Date.now() - d.getTime()
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return '刚刚'
  if (diff < hour) return Math.floor(diff / minute) + '分钟前'
  if (diff < day) return Math.floor(diff / hour) + '小时前'
  const pad = (n: number) => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 是否新发布（2 小时内） */
export function isNewTask(createdAt?: string): boolean {
  if (!createdAt) return false
  const t = new Date(createdAt.replace(/-/g, '/')).getTime()
  if (Number.isNaN(t)) return false
  return Date.now() - t < 2 * 60 * 60 * 1000
}

/** 截止时间 → 「剩 3 小时」「今天 18:00」这类轻量文案 */
export function deadlineText(deadline?: string | null): string {
  if (!deadline) return '尽快'
  const d = new Date(deadline.replace(/-/g, '/'))
  const time = d.getTime()
  if (Number.isNaN(time)) return '尽快'
  const diff = time - Date.now()
  const hour = 60 * 60 * 1000
  const day = 24 * hour
  const pad = (n: number) => (n < 10 ? '0' + n : '' + n)

  if (diff <= 0) return '已截止'
  if (diff < hour) return '剩 ' + Math.max(1, Math.floor(diff / (60 * 1000))) + ' 分钟'
  if (diff < day) return '剩 ' + Math.floor(diff / hour) + ' 小时'
  if (diff < 7 * day) return '剩 ' + Math.floor(diff / day) + ' 天'
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} 前`
}

/** 距离文案：后端没算出来时兜底「校内」 */
export function distanceText(km?: number | null): string {
  if (km === null || km === undefined) return '校内'
  const n = Number(km)
  if (Number.isNaN(n)) return '校内'
  if (n < 0.1) return '近在眼前'
  if (n < 1) return Math.round(n * 1000) + 'm'
  return n.toFixed(1) + 'km'
}

/** 金额：整数不显示小数，避免「¥30.00」的商务感 */
export function moneyText(value?: number | string | null): string {
  const n = Number(value || 0)
  if (Number.isNaN(n)) return '0'
  return Number.isInteger(n) ? String(n) : n.toFixed(2)
}

/** 今天日期，用于头部问候区 */
export function todayText(): string {
  const d = new Date()
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
  return `${d.getMonth() + 1}月${d.getDate()}日 ${week}`
}

/** 根据时间返回问候语 */
export function greeting(): string {
  const h = new Date().getHours()
  if (h < 6) return '熬夜啦'
  if (h < 11) return 'Hi，同学'
  if (h < 14) return '中午好，同学'
  if (h < 18) return 'Hi，同学'
  return '晚上好，同学'
}
