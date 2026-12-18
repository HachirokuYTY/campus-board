import { request } from '../../utils/request'
import { STATUS, formatTime } from '../../utils/util'

Page({
  data: {
    STATUS,
    status: 'all',        // all | 0 | 2 | 4
    activeCategory: '',
    categories: [
      { key: '', name: '全部', icon: 'cat-all' },
      { key: '取快递', name: '取快递', icon: 'cat-package' },
      { key: '代买', name: '代买', icon: 'cat-coffee' },
      { key: '打印', name: '打印', icon: 'cat-printer' },
      { key: '跑腿', name: '跑腿', icon: 'cat-run' },
      { key: '代购', name: '代购', icon: 'cat-bag' },
    ],
    list: [] as ITask[],
    page: 1,
    size: 10,
    loading: false,
    finished: false,
    seq: 0,            // 请求序号：筛选/搜索变化后丢弃过期返回
    searchOpen: false, // 顶部搜索栏是否展开
    keyword: '',
    searchHints: ['取快递', '代拿外卖', '打印资料', '带饭', '寄快递', '辅导作业'],
    unreadCount: 0,    // 右上角铃铛未读红点
  },

  onShow() {
    const tabBar = (this as any).getTabBar && (this as any).getTabBar()
    if (tabBar) tabBar.updateTabs('/pages/index/index')
    this.refresh()
    this.fetchUnread()
    this.startUnreadPolling()
  },

  onHide() {
    this.stopUnreadPolling()
  },

  onPullDownRefresh() {
    this.refresh().finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    this.loadMore()
  },

  onUnload() {
    this.clearSearchTimer()
    this.stopUnreadPolling()
  },

  clearSearchTimer() {
    const t = (this as any)._searchTimer
    if (t) {
      clearTimeout(t)
      ;(this as any)._searchTimer = null
    }
  },

  // ===== 未读通知 =====
  fetchUnread() {
    if (!wx.getStorageSync('token')) {
      if (this.data.unreadCount !== 0) this.setData({ unreadCount: 0 })
      return
    }
    request<{ count: number }>({ url: '/api/notifications/unread' })
      .then(res => this.setData({ unreadCount: (res.data && res.data.count) || 0 }))
      .catch(() => { /* 静默失败，不影响首页主流程 */ })
  },

  startUnreadPolling() {
    this.stopUnreadPolling()
    ;(this as any)._unreadTimer = setInterval(() => this.fetchUnread(), 30000)
  },

  stopUnreadPolling() {
    const t = (this as any)._unreadTimer
    if (t) {
      clearInterval(t)
      ;(this as any)._unreadTimer = null
    }
  },

  refresh() {
    // 清空列表并作废进行中的请求，避免旧结果覆盖新条件
    this.setData({
      page: 1,
      finished: false,
      list: [],
      loading: false,
      seq: this.data.seq + 1,
    })
    return this.loadMore()
  },

  loadMore(): Promise<void> {
    if (this.data.loading || this.data.finished) return Promise.resolve()
    const seq = this.data.seq
    this.setData({ loading: true })
    const { status, activeCategory, keyword, page, size } = this.data
    const params: Record<string, any> = { page, size }
    if (status !== 'all') params.status = status
    if (activeCategory) params.tag = activeCategory
    if (keyword) params.keyword = keyword
    return request<ITask[]>({ url: '/api/tasks', data: params })
      .then(res => {
        if (seq !== this.data.seq) return   // 条件已变，丢弃过期结果
        const items = (res.data || []).map(t => {
          t.tagList = t.tags ? t.tags.split(',').filter(Boolean) : []
          ;(t as any).participants = t.receiver_id ? 2 : 1
          ;(t as any).woodTag = t.tagList[0] ? String(t.tagList[0]).slice(0, 2) : '任务'
          ;(t as any).timeText = formatTime(t.created_at)
          return t
        })
        this.setData({
          list: this.data.list.concat(items),
          page: this.data.page + 1,
          finished: items.length < size,
        })
      })
      .finally(() => {
        if (seq === this.data.seq) this.setData({ loading: false })
      })
  },

  // ===== 顶部搜索 =====
  toggleSearch() {
    const open = !this.data.searchOpen
    this.setData({ searchOpen: open })
    if (!open) {
      this.clearSearchTimer()
      if (this.data.keyword) {
        this.setData({ keyword: '' })
        this.refresh()
      }
    }
  },

  onSearchInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ keyword: (e.detail.value || '') as string })
    // 输入即搜（350ms 防抖）
    this.clearSearchTimer()
    ;(this as any)._searchTimer = setTimeout(() => this.refresh(), 350)
  },

  onSearchConfirm(e: WechatMiniprogram.CustomEvent) {
    this.clearSearchTimer()
    const keyword = (e.detail.value || '') as string
    if (keyword !== this.data.keyword) this.setData({ keyword })
    this.refresh()
  },

  goNotifications() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    wx.navigateTo({ url: '/pages/notifications/notifications' })
  },

  onStatus(e: WechatMiniprogram.CustomEvent) {
    this.setData({ status: e.currentTarget.dataset.status as string })
    this.refresh()
  },

  onCategory(e: WechatMiniprogram.CustomEvent) {
    this.setData({ activeCategory: e.currentTarget.dataset.key as string })
    this.refresh()
  },

  goDetail(e: WechatMiniprogram.CustomEvent) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id })
  },

  goAccept(e: WechatMiniprogram.CustomEvent) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id })
  },

  goPublish() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    wx.navigateTo({ url: '/pages/publish/publish' })
  },
})
