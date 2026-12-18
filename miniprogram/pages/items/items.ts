import { request } from '../../utils/request'

Page({
  data: {
    keyword: '',
    categories: [
      { key: '', name: '全部', icon: 'cat-all' },
      { key: '教材书籍', name: '教材书籍', icon: 'cat-book' },
      { key: '数码电子', name: '数码电子', icon: 'cat-digital' },
      { key: '生活用品', name: '生活用品', icon: 'cat-life' },
      { key: '运动出行', name: '运动出行', icon: 'cat-sport' },
      { key: '玩偶周边', name: '玩偶周边', icon: 'cat-toy' },
      { key: '美妆洗护', name: '美妆洗护', icon: 'cat-beauty' },
    ],
    activeCategory: '',
    sort: 'default',   // default | latest | price_asc | price_desc
    list: [] as IItem[],
    page: 1,
    size: 10,
    loading: false,
    finished: false,
    seq: 0,          // 请求序号：条件变化后丢弃旧请求的返回
  },

  onShow() {
    const tabBar = (this as any).getTabBar && (this as any).getTabBar()
    if (tabBar) tabBar.updateTabs('/pages/items/items')
    this.refresh()
  },

  onCoverError(e: WechatMiniprogram.CustomEvent) {
    const index = this.data.list.findIndex(item => item.id === Number(e.currentTarget.dataset.id))
    if (index >= 0) this.setData({ ['list[' + index + '].imageList']: [] })
  },

  onReachBottom() {
    this.loadMore()
  },

  onUnload() {
    this.clearSearchTimer()
  },

  clearSearchTimer() {
    const t = (this as any)._searchTimer
    if (t) {
      clearTimeout(t)
      ;(this as any)._searchTimer = null
    }
  },

  refresh() {
    // 清空列表并作废进行中的请求，避免旧结果回来覆盖新条件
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
    const { keyword, activeCategory, page, size } = this.data
    const params: Record<string, any> = { page, size }
    if (activeCategory) params.category = activeCategory
    if (keyword) params.keyword = keyword
    return request<IItem[]>({ url: '/api/items', data: params })
      .then(res => {
        if (seq !== this.data.seq) return   // 条件已变，丢弃过期结果
        const items = (res.data || []).map(it => {
          it.imageList = it.images ? it.images.split(',').filter(Boolean) : []
          ;(it as any).favorited = false
          return it
        })
        this.setData({
          list: this.data.list.concat(items),
          page: this.data.page + 1,
          finished: items.length < size,
        })
        this.applySort()
        this.markFavorites()
      })
      .finally(() => {
        if (seq === this.data.seq) this.setData({ loading: false })
      })
  },

  // 标记已收藏
  markFavorites() {
    request<IItem[]>({ url: '/api/items/favorites' }).then(res => {
      const ids = (res.data || []).map(i => i.id)
      const list = this.data.list.map(it => {
        ;(it as any).favorited = ids.indexOf(it.id) > -1
        return it
      })
      this.setData({ list })
    }).catch(() => {})
  },

  applySort() {
    const { sort } = this.data
    const list = this.data.list.slice()
    if (sort === 'price_asc') list.sort((a, b) => Number(a.price) - Number(b.price))
    else if (sort === 'price_desc') list.sort((a, b) => Number(b.price) - Number(a.price))
    this.setData({ list })
  },

  onSort(e: WechatMiniprogram.CustomEvent) {
    let sort = e.currentTarget.dataset.sort as string
    if (sort === 'price') {
      sort = this.data.sort === 'price_asc' ? 'price_desc' : 'price_asc'
    }
    this.setData({ sort })
    this.applySort()
  },

  onCategory(e: WechatMiniprogram.CustomEvent) {
    this.setData({ activeCategory: e.currentTarget.dataset.key as string })
    this.refresh()
  },

  onKeywordInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ keyword: e.detail.value as string })
    // 输入即搜（350ms 防抖），不必依赖键盘「搜索」键
    this.clearSearchTimer()
    ;(this as any)._searchTimer = setTimeout(() => this.refresh(), 350)
  },

  onSearch(e?: WechatMiniprogram.CustomEvent) {
    this.clearSearchTimer()
    const value = e && e.detail ? (e.detail.value as string) : undefined
    if (typeof value === 'string' && value !== this.data.keyword) {
      this.setData({ keyword: value })
    }
    this.refresh()
  },

  clearKeyword() {
    this.clearSearchTimer()
    this.setData({ keyword: '' })
    this.refresh()
  },

  toggleFavorite(e: WechatMiniprogram.CustomEvent) {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    const id = e.currentTarget.dataset.id as number
    request<{ favorited: boolean }>({ url: '/api/items/' + id + '/favorite', method: 'POST' }).then(res => {
      const favorited = (res.data as any).favorited
      const list = this.data.list.map(it => {
        if (it.id === id) (it as any).favorited = favorited
        return it
      })
      this.setData({ list })
      wx.showToast({ title: favorited ? '已收藏' : '已取消收藏', icon: 'none' })
    })
  },

  goDetail(e: WechatMiniprogram.CustomEvent) {
    wx.navigateTo({ url: '/pages/item-detail/item-detail?id=' + e.currentTarget.dataset.id })
  },

  goPublish() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    wx.navigateTo({ url: '/pages/item-publish/item-publish' })
  },
})
