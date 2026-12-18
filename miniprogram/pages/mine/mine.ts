import { request } from '../../utils/request'
import { STATUS, formatTime } from '../../utils/util'

Page({
  data: {
    STATUS,
    userInfo: null as IUserInfo | null,
    memberInfo: null as IMemberInfo | null,
    unreadCount: 0,
    tab: 'published',   // published 我发布的 / received 我想要的
    list: [] as ITask[],
    groups: [
      {
        title: '我的任务',
        items: [
          { icon: 'fn-reward', name: '我的奖励', url: '/pages/badges/badges' },
          { icon: 'fn-rank', name: '活力榜', url: '/pages/rank/rank' },
          { icon: 'fn-member', name: '会员中心', url: '/pages/member/member' },
          { icon: 'fn-invite', name: '我邀请', url: '' },
        ],
      },
      {
        title: '我的足迹',
        items: [
          { icon: 'fn-favorite', name: '我的收藏', url: '' },
          { icon: 'fn-trace', name: '足迹', url: '' },
        ],
      },
      {
        title: '服务',
        items: [
          { icon: 'fn-help', name: '客服帮助', url: '' },
          { icon: 'fn-setting', name: '设置', url: '/pages/settings/settings' },
        ],
      },
    ],
  },

  onShow() {
    const tabBar = (this as any).getTabBar && (this as any).getTabBar()
    if (tabBar) tabBar.updateTabs('/pages/mine/mine')
    this.fetchUser()
  },

  fetchUser() {
    const app = getApp<IAppOption>()
    request<IUserInfo>({ url: '/api/user/info' })
      .then(res => {
        const userInfo = res.data as IUserInfo
        this.setData({ userInfo })
        app.globalData.userInfo = userInfo
        wx.setStorageSync('user', userInfo)
        this.fetchList()
        this.fetchMember()
        this.fetchUnread()
      })
      .catch(() => {
        this.setData({ userInfo: null, memberInfo: null, list: [] })
      })
  },

  fetchMember() {
    request<IMemberInfo>({ url: '/api/member' })
      .then(res => this.setData({ memberInfo: res.data as IMemberInfo }))
      .catch(() => {})
  },

  fetchUnread() {
    request<{ count: number }>({ url: '/api/notifications/unread' }).then(res => {
      this.setData({ unreadCount: (res.data as any).count || 0 })
    }).catch(() => {})
  },

  fetchList() {
    const url = this.data.tab === 'published' ? '/api/tasks/mine/published' : '/api/tasks/mine/received'
    request<ITask[]>({ url }).then(res => {
      const list = (res.data || []).map(t => {
        t.tagList = t.tags ? t.tags.split(',').filter(Boolean) : []
        ;(t as any).woodTag = t.tagList[0] ? String(t.tagList[0]).slice(0, 2) : '任务'
        ;(t as any).timeText = formatTime(t.created_at)
        ;(t as any).participants = t.receiver_id ? 2 : 1
        return t
      })
      this.setData({ list })
    })
  },

  switchTab(e: WechatMiniprogram.CustomEvent) {
    this.setData({ tab: e.currentTarget.dataset.tab as string })
    this.fetchList()
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goBalance() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    wx.navigateTo({ url: '/pages/balance/balance' })
  },

  goDetail(e: WechatMiniprogram.CustomEvent) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id })
  },

  goPage(e: WechatMiniprogram.CustomEvent) {
    const url = e.currentTarget.dataset.url as string
    if (!url) {
      wx.showToast({ title: '功能开发中', icon: 'none' })
      return
    }
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    wx.navigateTo({ url })
  },
})
