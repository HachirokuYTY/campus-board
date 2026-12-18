import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'
import { formatTime } from '../../utils/util'

Page({
  behaviors: [themeBehavior],
  data: {
    list: [] as any[],
  },

  onShow() {
    this.fetch()
  },

  fetch() {
    request<any[]>({ url: '/api/notifications' }).then(res => {
      const list = (res.data || []).map(n => {
        ;(n as any).createdText = formatTime(n.created_at)
        return n
      })
      this.setData({ list })
      // 标记已读
      request({ url: '/api/notifications/read', method: 'POST' }).catch(() => {})
    })
  },
})
