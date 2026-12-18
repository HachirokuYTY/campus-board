import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'

Page({
  behaviors: [themeBehavior],
  data: {
    info: null as IMemberInfo | null,
    benefits: [
      { icon: '🔰', name: '专属标识', desc: '会员等级标识展示在个人中心' },
      { icon: '📈', name: '优先展示', desc: '发布的任务在广场获得更多曝光' },
      { icon: '🎖️', name: '专属勋章', desc: '解锁更多会员专属成就勋章' },
      { icon: '💬', name: '无限沟通', desc: '更多咨询次数与沟通权限' },
    ],
  },

  onShow() {
    this.fetch()
  },

  fetch() {
    request<IMemberInfo>({ url: '/api/member' }).then(res => {
      this.setData({ info: res.data as IMemberInfo })
    })
  },
})
