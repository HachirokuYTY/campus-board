// ============================================================
// 主题管理 · 浅色 / 深色 / 跟随系统
// 颜色的实际取值在 app.scss 的 --c-* 变量里，这里只负责切换 class
// ============================================================

export type ThemeMode = 'light' | 'dark' | 'follow'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'themeMode'

export const THEME_OPTIONS: { value: ThemeMode; label: string; emoji: string }[] = [
  { value: 'light', label: '浅色', emoji: '☀️' },
  { value: 'dark', label: '深色', emoji: '🌙' },
  { value: 'follow', label: '跟随系统', emoji: '🔄' },
]

// 各页面导航栏风格：brand = 橙色品牌头，plain = 奶油白
const NAV_BRAND_PAGES = ['pages/index/index', 'pages/items/items', 'pages/mine/mine']

export function getThemeMode(): ThemeMode {
  const v = wx.getStorageSync(STORAGE_KEY)
  return v === 'light' || v === 'dark' || v === 'follow' ? v : 'follow'
}

export function setThemeMode(mode: ThemeMode): void {
  wx.setStorageSync(STORAGE_KEY, mode)
}

export function systemPrefersDark(): boolean {
  try {
    const info = wx.getSystemInfoSync() as any
    return info.theme === 'dark'
  } catch (e) {
    return false
  }
}

/** 当前实际生效的明暗（把 follow 解析成 light / dark） */
export function getResolvedTheme(): ResolvedTheme {
  const mode = getThemeMode()
  if (mode === 'follow') return systemPrefersDark() ? 'dark' : 'light'
  return mode
}

/** 挂在页面根节点上的 class，样式表通过它切换令牌 */
export function getThemeClass(): string {
  return 'theme-' + getThemeMode()
}

/** 同步原生导航栏 / 下拉背景色（手动切换与跟随系统都覆盖） */
export function applySystemChrome(route?: string): void {
  const resolved = getResolvedTheme()
  const isBrand = !!route && NAV_BRAND_PAGES.indexOf(route) >= 0

  const navBg = isBrand
    ? resolved === 'dark'
      ? '#7a4a32'
      : '#ffaf7a'
    : resolved === 'dark'
      ? '#2a2420'
      : '#fff8f1'

  // 品牌头（橙色/深棕）配白字；奶油白导航在浅色下配黑字
  const frontColor = isBrand || resolved === 'dark' ? '#ffffff' : '#000000'

  try {
    wx.setNavigationBarColor({
      frontColor,
      backgroundColor: navBg,
      animation: { duration: 200, timingFunc: 'easeIn' },
    })
  } catch (e) {
    /* 自定义导航栏页面会失败，忽略 */
  }

  try {
    wx.setBackgroundColor({
      backgroundColor: resolved === 'dark' ? '#1f1b18' : '#fff8f1',
      backgroundColorTop: navBg,
      backgroundColorBottom: resolved === 'dark' ? '#1f1b18' : '#fff8f1',
    })
  } catch (e) {
    /* 低版本不支持，忽略 */
  }
}

/** 把主题 class 与导航栏配色同步到某个页面实例（behavior 与页面都可调用） */
export function syncPageTheme(inst: any): void {
  if (!inst || !inst.setData) return
  const cls = getThemeClass()
  if (!inst.data || inst.data.themeClass !== cls) {
    inst.setData({ themeClass: cls })
  }
  applySystemChrome(inst.route || currentRoute())
}

/** 取当前页面路由，用于导航栏配色 */
export function currentRoute(): string {
  const stack = getCurrentPages()
  const page = stack[stack.length - 1] as any
  return (page && page.route) || ''
}
