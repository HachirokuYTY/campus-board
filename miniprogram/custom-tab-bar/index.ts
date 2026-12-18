Component({
  data: {
    selected: 0,
    tabs: [] as { pagePath: string; text: string; icon: string }[],
  },

  lifetimes: {
    attached() {
      this.updateTabs('')
    },
  },

  methods: {
    // 根据用户角色动态渲染 tab（管理员只显示「我的」）
    updateTabs(path: string) {
      const app = getApp<IAppOption>()
      const user = (wx.getStorageSync('user') as IUserInfo) || app.globalData.userInfo || null
      const isAdmin = !!user && user.role === 1
      const tabs = isAdmin
        ? [{ pagePath: '/pages/mine/mine', text: '我的', icon: 'tab-mine' }]
        : [
            { pagePath: '/pages/index/index', text: '任务广场', icon: 'tab-task' },
            { pagePath: '/pages/items/items', text: '闲置市场', icon: 'tab-idle' },
            { pagePath: '/pages/mine/mine', text: '我的', icon: 'tab-mine' },
          ]
      const idx = tabs.findIndex(t => t.pagePath === path)
      this.setData({ tabs, selected: idx >= 0 ? idx : 0 })
    },

    switchTab(e: WechatMiniprogram.CustomEvent) {
      const path = e.currentTarget.dataset.path as string
      wx.switchTab({ url: path })
    },
  },
})
