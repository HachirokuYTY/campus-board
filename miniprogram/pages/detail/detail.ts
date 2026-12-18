import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'
import { STATUS, formatTime } from '../../utils/util'

Page({
  behaviors: [themeBehavior],
  data: {
    STATUS,
    id: '',
    task: null as ITask | null,
    isPublisher: false,
    isReceiver: false,
    myReviewed: false,
    // 评价弹窗
    reviewVisible: false,
    reviewRating: 5,
    reviewContent: '',
  },

  onLoad(options: Record<string, string | undefined>) {
    this.setData({ id: options.id || '' })
  },

  onShow() {
    this.fetch()
  },

  getUserId(): number | null {
    const app = getApp<IAppOption>()
    const user = app.globalData.userInfo || (wx.getStorageSync('user') as IUserInfo) || null
    return user ? user.id : null
  },

  fetch() {
    request<ITask>({ url: '/api/tasks/' + this.data.id }).then(res => {
      const task = res.data as ITask
      task.tagList = task.tags ? task.tags.split(',').filter(Boolean) : []
      task.createdText = formatTime(task.created_at)
      const uid = this.getUserId()
      const myReviewed = (task.reviews || []).some(r => r.reviewer_id === uid)
      this.setData({
        task,
        isPublisher: task.publisher_id === uid,
        isReceiver: task.receiver_id === uid,
        myReviewed,
      })
    })
  },

  // ---- 状态流转操作 ----
  accept() { this.action('/accept', '接单成功') },
  start() { this.action('/start', '已开始任务') },
  finish() { this.action('/finish', '已提交完成，等待验收') },

  confirm() {
    wx.showModal({
      title: '确认验收',
      content: '确认对方已完成委托？验收后积分将结算给对方。',
      success: r => { if (r.confirm) this.action('/confirm', '验收成功，积分已结算') },
    })
  },

  cancel() {
    wx.showModal({
      title: '取消任务',
      content: '取消后积分将退回你的账户。',
      success: r => { if (r.confirm) this.action('/cancel', '已取消并退款') },
    })
  },

  action(path: string, msg: string) {
    request({ url: '/api/tasks/' + this.data.id + path, method: 'POST' }).then(() => {
      wx.showToast({ title: msg, icon: 'success' })
      this.fetch()
    })
  },

  goChat() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    const task = this.data.task
    if (!task) return
    let url = '/pages/chat/chat?taskId=' + task.id
    if (this.data.isReceiver) {
      // 接单者联系发布者
      url += '&peerId=' + task.publisher_id
    } else if (this.data.isPublisher) {
      // 发布者已接单联系接单者；未接单则进入留言模式（不带 peerId）
      if (task.receiver_id) url += '&peerId=' + task.receiver_id
    } else {
      // 潜在接单者咨询发布者
      url += '&peerId=' + task.publisher_id
    }
    wx.navigateTo({ url })
  },

  // ---- 评价 ----
  openReview() { this.setData({ reviewVisible: true, reviewRating: 5, reviewContent: '' }) },
  closeReview() { this.setData({ reviewVisible: false }) },

  onStar(e: WechatMiniprogram.CustomEvent) {
    this.setData({ reviewRating: Number(e.currentTarget.dataset.n) })
  },

  onReviewInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ reviewContent: e.detail.value as string })
  },

  submitReview() {
    request({
      url: '/api/tasks/' + this.data.id + '/review',
      method: 'POST',
      data: { rating: this.data.reviewRating, content: this.data.reviewContent },
    }).then(() => {
      wx.showToast({ title: '评价成功', icon: 'success' })
      this.setData({ reviewVisible: false })
      this.fetch()
    })
  },
})
