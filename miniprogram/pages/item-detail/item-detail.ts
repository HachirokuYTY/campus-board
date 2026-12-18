import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'
import { formatTime } from '../../utils/util'

Page({
  behaviors: [themeBehavior],
  data: {
    id: '',
    item: null as IItem | null,
    favorited: false,
    isSeller: false,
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
    request<IItem>({ url: '/api/items/' + this.data.id }).then(res => {
      const item = res.data as IItem
      item.imageList = item.images ? item.images.split(',').filter(Boolean) : []
      ;(item as any).createdText = formatTime(item.created_at)
      const uid = this.getUserId()
      this.setData({ item, isSeller: item.user_id === uid })
      this.checkFavorite()
    })
  },

  onImageError(e: WechatMiniprogram.CustomEvent) {
    if (!this.data.item) return
    const imageList = (this.data.item.imageList || []).filter(url => url !== e.currentTarget.dataset.src)
    this.setData({ 'item.imageList': imageList })
  },

  checkFavorite() {
    if (!wx.getStorageSync('token')) return
    request<IItem[]>({ url: '/api/items/favorites' }).then(res => {
      const list = res.data || []
      this.setData({ favorited: list.some(f => f.id === Number(this.data.id)) })
    }).catch(() => {})
  },

  toggleFavorite() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    request<{ favorited: boolean }>({ url: '/api/items/' + this.data.id + '/favorite', method: 'POST' }).then(res => {
      const favorited = (res.data as any).favorited
      this.setData({ favorited })
      wx.showToast({ title: favorited ? '已收藏' : '已取消收藏', icon: 'none' })
    })
  },

  goChat() {
    if (!wx.getStorageSync('token')) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    const item = this.data.item
    if (!item) return
    const uid = this.getUserId()
    // 卖家进入不带 peerId（查看所有咨询），买家进入带 peerId=卖家
    const url = '/pages/item-chat/item-chat?itemId=' + item.id + (item.user_id === uid ? '' : '&peerId=' + item.user_id)
    wx.navigateTo({ url })
  },

  markSold() {
    wx.showModal({
      title: '标记已售出',
      content: '确定将该物品标记为已售出吗？',
      success: r => {
        if (r.confirm) {
          request({ url: '/api/items/' + this.data.id + '/sold', method: 'POST' }).then(() => {
            wx.showToast({ title: '已标记售出', icon: 'success' })
            this.fetch()
          })
        }
      },
    })
  },
})
