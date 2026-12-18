import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'

Page({
  behaviors: [themeBehavior],
  data: {
    badges: [] as IBadge[],
    earnedCount: 0,
  },

  onShow() {
    this.fetch()
  },

  fetch() {
    request<IBadge[]>({ url: '/api/badges' }).then(res => {
      const badges = res.data || []
      this.setData({
        badges,
        earnedCount: badges.filter(b => b.earned).length,
      })
    })
  },
})
