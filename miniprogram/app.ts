import { request } from './utils/request'

App<IAppOption>({
  globalData: {
    userInfo: null,
  },
  onLaunch() {
    // 启动时恢复本地登录态
    this.globalData.userInfo = wx.getStorageSync('user') || null

    // 跟随系统主题时，系统明暗切换后同步当前页面
    if (wx.onThemeChange) {
      wx.onThemeChange(() => {
        const pages = getCurrentPages()
        const current = pages[pages.length - 1] as any
        if (current && typeof current.syncTheme === 'function') {
          current.syncTheme()
        }
      })
    }

    if (wx.getStorageSync('token')) {
      this.fetchUserInfo()
    }
  },
  // 拉取最新用户信息（余额、评分、认证状态等）
  fetchUserInfo() {
    request<IUserInfo>({ url: '/api/user/info' })
      .then(res => {
        this.globalData.userInfo = res.data as IUserInfo
        wx.setStorageSync('user', res.data)
      })
      .catch(() => {})
  },
})
