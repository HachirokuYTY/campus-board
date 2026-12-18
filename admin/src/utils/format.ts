const pad = (n: number) => String(n).padStart(2, '0');

/** 统一 YYYY-MM-DD HH:mm */
export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(String(value).replace(/-/g, '/'));
  if (Number.isNaN(d.getTime())) return String(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(value?: string | Date | null): string {
  return formatDateTime(value).slice(0, 10);
}

/** 相对时间：刚刚 / 3 分钟前 / 2 小时前 / 昨天 / 具体日期 */
export function relativeTime(value?: string | Date | null): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(String(value).replace(/-/g, '/'));
  if (Number.isNaN(d.getTime())) return String(value);
  const diff = Date.now() - d.getTime();
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 48 * 60 * 60 * 1000) return '昨天';
  return formatDateTime(d).slice(5, 16);
}

export function formatMoney(value?: number | string | null): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '¥0.00';
  return `¥${n.toFixed(2)}`;
}

/** 等待时长 → 人类可读 */
export function waitText(minutes?: number | string | null): string {
  const m = Number(minutes) || 0;
  if (m < 60) return `${m} 分钟`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} 小时`;
  return `${Math.floor(m / 1440)} 天 ${Math.floor((m % 1440) / 60)} 小时`;
}

/**
 * 图片地址归一化：历史数据里存了带内网 IP 的绝对地址（如 http://10.x.x.x:3000/uploads/x.jpg），
 * 浏览器无法访问，这里统一回退到同源路径，交给 vite / nginx 代理。
 */
export function assetUrl(url?: string | null): string {
  const s = String(url || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) {
    try {
      const parsed = new URL(s);
      return parsed.pathname + parsed.search;
    } catch (e) {
      return s;
    }
  }
  return s;
}

export function maskPhone(phone?: string | null): string {
  const s = String(phone || '');
  if (s.length < 7) return s || '—';
  return `${s.slice(0, 3)}****${s.slice(-4)}`;
}

export function maskStudentNo(no?: string | null): string {
  const s = String(no || '');
  if (s.length < 5) return s || '未填写';
  return `${s.slice(0, 3)}****${s.slice(-2)}`;
}

export function todayText(): string {
  const d = new Date();
  const week = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 · 星期${week}`;
}

export function greetingText(): string {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早安';
  if (h < 14) return '午安';
  if (h < 18) return '下午好';
  return '晚上好';
}
