import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'

Page({
  behaviors: [themeBehavior],
  data: { loading: false, loggedIn: false },

  onLoad() {
    this.setData({ loggedIn: Boolean(wx.getStorageSync('token')) })
  },

  onLogin() {
    if (this.data.loading) return
    this.setData({ loading: true })
    wx.login({
      success: ({ code }) => {
        request<{ token: string; user: IUserInfo }>({
          url: '/api/auth/login',
          method: 'POST',
          data: { code },
        }).then(({ data }) => {
          if (!data) return
          wx.setStorageSync('token', data.token)
          wx.setStorageSync('user', data.user)
          getApp<IAppOption>().globalData.userInfo = data.user
          this.setData({ loggedIn: true })
        }).catch(() => {}).finally(() => this.setData({ loading: false }))
      },
      fail: () => {
        this.setData({ loading: false })
        wx.showToast({ title: '微信登录失败，请重试', icon: 'none' })
      },
    })
  },

  back() {
    if (getCurrentPages().length > 1) wx.navigateBack()
    else wx.switchTab({ url: '/pages/mine/mine' })
  },
})
