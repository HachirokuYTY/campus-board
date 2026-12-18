import { request, BASE_URL } from '../../utils/request'
import { getThemeMode, setThemeMode, THEME_OPTIONS, ThemeMode } from '../../utils/theme'
import themeBehavior from '../../behaviors/theme'

const app = getApp<IAppOption>()

Page({
  behaviors: [themeBehavior],

  data: {
    userInfo: null as IUserInfo | null,
    cacheSize: '0KB',
    version: '1.0.0',
    themeOptions: THEME_OPTIONS,
    themeMode: 'follow',
  },

  onLoad() {
    this.setData({ themeMode: getThemeMode() })
  },

  onShow() {
    this.fetchUser()
    this.calcCacheSize()
    this.setData({ themeMode: getThemeMode() })
  },

  fetchUser() {
    const user = app.globalData.userInfo || (wx.getStorageSync('user') as IUserInfo) || null
    this.setData({ userInfo: user })
  },

  // 更新后重新拉取用户信息，同步到全局和缓存
  refreshUser() {
    request<IUserInfo>({ url: '/api/user/info' }).then(res => {
      const userInfo = res.data as IUserInfo
      app.globalData.userInfo = userInfo
      wx.setStorageSync('user', userInfo)
      this.setData({ userInfo })
    }).catch(() => {})
  },

  // 主题切换：浅色 / 深色 / 跟随系统
  onThemeChange(e: WechatMiniprogram.CustomEvent) {
    const mode = e.detail.value as ThemeMode
    setThemeMode(mode)
    this.setData({ themeMode: mode })
    ;(this as any).syncTheme()
    const label = (THEME_OPTIONS.find(o => o.value === mode) || THEME_OPTIONS[2]).label
    wx.showToast({ title: '已切换为' + label, icon: 'none' })
  },

  calcCacheSize() {
    try {
      const info = wx.getStorageInfoSync()
      this.setData({ cacheSize: Math.round(info.currentSize || 0) + 'KB' })
    } catch (e) {
      this.setData({ cacheSize: '0KB' })
    }
  },

  // 更改用户名（弹窗输入）
  editName() {
    wx.showModal({
      title: '更改用户名',
      editable: true,
      placeholderText: '请输入新用户名',
      success: r => {
        if (r.confirm && r.content && r.content.trim()) {
          request({ url: '/api/user/info', method: 'PUT', data: { nickname: r.content.trim() } })
            .then(() => {
              wx.showToast({ title: '用户名已更新', icon: 'success' })
              this.refreshUser()
            })
        }
      },
    })
  },

  // 选择并上传头像
  onChooseAvatar(e: WechatMiniprogram.CustomEvent) {
    const tempFilePath = (e as any).detail.avatarUrl as string
    if (!tempFilePath) return
    wx.uploadFile({
      url: BASE_URL + '/api/upload',
      filePath: tempFilePath,
      name: 'file',
      header: { 'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '') },
      success: res => {
        try {
          const data = JSON.parse(res.data)
          if (data.code === 0) {
            request({ url: '/api/user/info', method: 'PUT', data: { avatar: data.data.url } })
              .then(() => {
                wx.showToast({ title: '头像已更新', icon: 'success' })
                this.refreshUser()
              })
          } else {
            wx.showToast({ title: data.message || '上传失败', icon: 'none' })
          }
        } catch (err) {
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      },
      fail: () => wx.showToast({ title: '上传失败', icon: 'none' }),
    })
  },

  // 清除缓存（保留登录态与主题）
  clearCache() {
    const token = wx.getStorageSync('token')
    const user = wx.getStorageSync('user')
    const theme = wx.getStorageSync('themeMode')
    wx.clearStorageSync()
    wx.setStorageSync('token', token)
    wx.setStorageSync('user', user)
    wx.setStorageSync('themeMode', theme)
    this.calcCacheSize()
    wx.showToast({ title: '缓存已清除', icon: 'success' })
  },

  about() {
    wx.showModal({
      title: '校园委托板',
      content: '版本 1.0.0\n校园互助委托平台',
      showCancel: false,
    })
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出当前账号吗？',
      confirmColor: '#ff7a45',
      success: r => {
        if (r.confirm) {
          wx.removeStorageSync('token')
          wx.removeStorageSync('user')
          app.globalData.userInfo = null
          wx.showToast({ title: '已退出登录', icon: 'success' })
          setTimeout(() => wx.switchTab({ url: '/pages/mine/mine' }), 1000)
        }
      },
    })
  },
})
