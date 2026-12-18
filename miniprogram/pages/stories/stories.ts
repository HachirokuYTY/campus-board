import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'
import { formatTime } from '../../utils/util'

Page({
  behaviors: [themeBehavior],
  data: {
    list: [] as IStory[],
    page: 1,
    size: 10,
    loading: false,
    finished: false,
    // 发布弹窗
    showPublish: false,
    title: '',
    content: '',
  },

  onShow() {
    this.refresh()
  },

  onReachBottom() {
    this.loadMore()
  },

  refresh() {
    this.setData({ page: 1, finished: false, list: [] })
    return this.loadMore()
  },

  loadMore(): Promise<void> {
    if (this.data.loading || this.data.finished) return Promise.resolve()
    this.setData({ loading: true })
    return request<IStory[]>({ url: '/api/stories', data: { page: this.data.page, size: this.data.size } })
      .then(res => {
        const items = (res.data || []).map(s => {
          ;(s as any).createdText = formatTime(s.created_at)
          return s
        })
        this.setData({
          list: this.data.list.concat(items),
          page: this.data.page + 1,
          finished: items.length < this.data.size,
        })
      })
      .finally(() => this.setData({ loading: false }))
  },

  goDetail(e: WechatMiniprogram.CustomEvent) {
    wx.navigateTo({ url: '/pages/story-detail/story-detail?id=' + e.currentTarget.dataset.id })
  },

  like(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget.dataset.id as number
    request({ url: '/api/stories/' + id + '/like', method: 'POST' }).then(() => {
      const list = this.data.list.map(s => {
        if (s.id === id) s.likes = (s.likes || 0) + 1
        return s
      })
      this.setData({ list })
    })
  },

  openPublish() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    this.setData({ showPublish: true, title: '', content: '' })
  },

  closePublish() {
    this.setData({ showPublish: false })
  },

  onTitleInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ title: e.detail.value as string })
  },

  onContentInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ content: e.detail.value as string })
  },

  submitPublish() {
    const { title, content } = this.data
    if (!title.trim() || !content.trim()) {
      wx.showToast({ title: '请填写标题和内容', icon: 'none' })
      return
    }
    request({ url: '/api/stories', method: 'POST', data: { title, content } }).then(() => {
      wx.showToast({ title: '发布成功', icon: 'success' })
      this.setData({ showPublish: false })
      this.refresh()
    })
  },
})
