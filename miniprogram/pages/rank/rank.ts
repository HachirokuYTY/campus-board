import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'

Page({
  behaviors: [themeBehavior],
  data: {
    list: [] as IRankItem[],
  },

  onShow() {
    this.fetch()
  },

  fetch() {
    request<IRankItem[]>({ url: '/api/rank' }).then(res => {
      this.setData({ list: res.data || [] })
    })
  },
})
