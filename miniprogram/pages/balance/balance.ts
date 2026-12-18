import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'
import { formatTime } from '../../utils/util'

interface IBalanceLog {
  id: number
  type: string
  amount: number
  balance_after: number
  ref_type: string
  ref_id: number
  remark: string
  created_at: string
}

const TYPE_META: Record<string, { label: string; cls: string }> = {
  welcome: { label: '新用户积分', cls: 'in' },
  freeze: { label: '托管冻结', cls: 'out' },
  settle: { label: '任务结算', cls: 'in' },
  refund: { label: '退款', cls: 'in' },
  arbitrate: { label: '仲裁', cls: 'in' },
}

Page({
  behaviors: [themeBehavior],
  data: {
    balance: '0.00',
    tabs: [
      { key: '', name: '全部' },
      { key: 'welcome', name: '新用户' },
      { key: 'freeze', name: '托管' },
      { key: 'settle', name: '结算' },
      { key: 'refund', name: '退款' },
      { key: 'arbitrate', name: '仲裁' },
    ],
    activeType: '',
    list: [] as any[],
    page: 1,
    size: 20,
    total: 0,
    loading: false,
    finished: false,
    seq: 0,
  },

  onShow() {
    this.fetchBalance()
    this.refresh()
  },

  onReachBottom() {
    this.loadMore()
  },

  onPullDownRefresh() {
    Promise.all([this.fetchBalance(), this.refresh()]).finally(() => wx.stopPullDownRefresh())
  },

  fetchBalance() {
    return request<IUserInfo>({ url: '/api/user/info' })
      .then(res => {
        const user = res.data as IUserInfo
        this.setData({ balance: Number(user.balance || 0).toFixed(2) })
        const app = getApp<IAppOption>()
        app.globalData.userInfo = user
        wx.setStorageSync('user', user)
      })
      .catch(() => {})
  },

  refresh() {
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

    const { activeType, page, size } = this.data
    const params: Record<string, any> = { page, size }
    if (activeType) params.type = activeType

    return request<{ list: IBalanceLog[]; total: number }>({ url: '/api/orders/balance-logs', data: params })
      .then(res => {
        if (seq !== this.data.seq) return
        const rows = (res.data && res.data.list) || []
        const total = (res.data && res.data.total) || 0
        const mapped = rows.map(r => {
          const meta = TYPE_META[r.type] || { label: r.type, cls: Number(r.amount) >= 0 ? 'in' : 'out' }
          return {
            ...r,
            typeLabel: meta.label,
            amountText: (Number(r.amount) >= 0 ? '+' : '-') + Math.abs(Number(r.amount)).toFixed(2),
            isIn: Number(r.amount) >= 0,
            balanceText: Number(r.balance_after || 0).toFixed(2),
            timeText: formatTime(r.created_at),
            remarkText: r.remark || meta.label,
          }
        })
        this.setData({
          list: this.data.list.concat(mapped),
          total,
          page: this.data.page + 1,
          finished: this.data.list.length + mapped.length >= total,
        })
      })
      .catch(() => {})
      .then(() => {
        if (seq === this.data.seq) this.setData({ loading: false })
      })
  },

  onType(e: WechatMiniprogram.CustomEvent) {
    const key = (e.currentTarget.dataset.key || '') as string
    if (key === this.data.activeType) return
    this.setData({ activeType: key })
    this.refresh()
  },

})
