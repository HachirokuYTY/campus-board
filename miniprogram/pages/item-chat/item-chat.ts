import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'

Page({
  behaviors: [themeBehavior],
  data: {
    itemId: '',
    peerId: '',
    messages: [] as IChatMessage[],
    content: '',
    userId: null as number | null,
    scrollIntoView: '',
    timer: null as number | null,
    submitting: false,
  },

  onLoad(options: Record<string, string | undefined>) {
    const app = getApp<IAppOption>()
    const user = app.globalData.userInfo || (wx.getStorageSync('user') as IUserInfo) || null
    this.setData({
      itemId: options.itemId || '',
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
    const timer = setInterval(() => this.fetch(), 3000)
    this.setData({ timer })
  },

  stopPolling() {
    if (this.data.timer) clearInterval(this.data.timer)
  },

  fetch() {
    request<IChatMessage[]>({ url: '/api/chat/item/' + this.data.itemId }).then(res => {
      const messages = res.data || []
      this.setData({
        messages,
        scrollIntoView: messages.length ? 'msg-' + (messages.length - 1) : '',
      })
    })
  },

  onInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ content: e.detail.value as string })
  },

  send() {
    const content = this.data.content.trim()
    if (!content || this.data.submitting) return
    if (!this.data.itemId) {
      wx.showToast({ title: '物品信息缺失，请返回重进', icon: 'none' })
      return
    }

    const data: Record<string, any> = { content }
    // 卖家进入时 URL 不带 peerId，取最近一条买家消息的发送者作为回复对象
    const peerId = Number(this.data.peerId) || this.resolvePeerId()
    if (peerId) data.peerId = peerId

    this.setData({ submitting: true })
    request({ url: '/api/chat/item/' + this.data.itemId, method: 'POST', data })
      .then(() => {
        this.setData({ content: '' })
        this.fetch()
      })
      .catch(() => { /* 失败提示已由 request 统一 toast */ })
      .then(() => this.setData({ submitting: false }))
  },

  /** 推断回复对象：最后一条「别人发给我」的消息发送者 */
  resolvePeerId(): number {
    const me = this.data.userId
    const list = this.data.messages || []
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i]
      if (m.from_user !== me && m.from_user !== 0) return m.from_user
    }
    return 0
  },
})
