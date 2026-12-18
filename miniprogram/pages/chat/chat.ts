import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'

Page({
  behaviors: [themeBehavior],
  data: {
    taskId: '',
    peerId: '',
    messages: [] as IChatMessage[],
    sessions: [] as IChatSession[],
    content: '',
    userId: null as number | null,
    scrollIntoView: '',
    timer: null as number | null,
  },

  onLoad(options: Record<string, string | undefined>) {
    const app = getApp<IAppOption>()
    const user = app.globalData.userInfo || (wx.getStorageSync('user') as IUserInfo) || null
    this.setData({
      taskId: options.taskId || '',
      peerId: options.peerId || '',
      userId: user ? user.id : null,
    })
  },

  onShow() {
    this.startPolling()
  },

  onHide() {
    this.stopPolling()
  },

  onUnload() {
    this.stopPolling()
  },

  startPolling() {
    this.fetch()
    // MVP 用轮询模拟实时，生产可升级为 WebSocket
    const timer = setInterval(() => this.fetch(), 3000)
    this.setData({ timer })
  },

  stopPolling() {
    if (this.data.timer) clearInterval(this.data.timer)
  },

  fetch() {
    const base = '/api/chat/' + this.data.taskId
    if (this.data.peerId) {
      // 点对点私聊模式
      request<IChatMessage[]>({ url: base + '?peerId=' + this.data.peerId }).then(res => {
        const messages = res.data || []
        this.setData({
          messages,
          scrollIntoView: messages.length ? 'msg-' + (messages.length - 1) : '',
        })
      })
    } else {
      // 留言模式（发布者）：留言消息 + 咨询会话列表
      request<IChatMessage[]>({ url: base }).then(res => {
        const messages = res.data || []
        this.setData({
          messages,
          scrollIntoView: messages.length ? 'msg-' + (messages.length - 1) : '',
        })
      })
      request<IChatSession[]>({ url: base + '/sessions' }).then(res => {
        this.setData({ sessions: res.data || [] })
      }).catch(() => {})
    }
  },

  onInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ content: e.detail.value as string })
  },

  send() {
    const content = this.data.content.trim()
    if (!content) return
    const data: Record<string, any> = { content }
    if (this.data.peerId) data.peerId = Number(this.data.peerId)
    request({ url: '/api/chat/' + this.data.taskId, method: 'POST', data })
      .then(() => {
        this.setData({ content: '' })
        this.fetch()
      })
  },

  // 发布者点击某个咨询会话进入点对点回复
  openSession(e: WechatMiniprogram.CustomEvent) {
    const peerId = e.currentTarget.dataset.peer
    wx.navigateTo({ url: '/pages/chat/chat?taskId=' + this.data.taskId + '&peerId=' + peerId })
  },
})
