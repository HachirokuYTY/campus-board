import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'
import { STATUS } from '../../utils/util'

Page({
  behaviors: [themeBehavior],
  data: {
    STATUS,
    keyword: '',
    profile: null as any,
    searchResults: [] as any[],
    mode: 'idle',   // idle | profile | list | notFound
    loading: false,
  },

  onInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ keyword: e.detail.value as string })
  },

  search() {
    const keyword = this.data.keyword.trim()
    if (!keyword) {
      wx.showToast({ title: '请输入用户ID或昵称', icon: 'none' })
      return
    }
    this.setData({ loading: true })
    if (/^\d+$/.test(keyword)) {
      // 纯数字按 ID 精确查
      this.searchById(keyword)
    } else {
      // 否则按昵称模糊搜索
      this.searchByName(keyword)
    }
  },

  searchById(id: string) {
    request({ url: '/api/profile/' + id })
      .then(res => {
        this.setData({ profile: res.data, searchResults: [], mode: 'profile' })
      })
      .catch(() => {
        this.setData({ profile: null, searchResults: [], mode: 'notFound' })
      })
      .finally(() => this.setData({ loading: false }))
  },

  searchByName(keyword: string) {
    request<any[]>({ url: '/api/user/search', data: { keyword } })
      .then(res => {
        const list = res.data || []
        if (list.length === 0) {
          this.setData({ profile: null, searchResults: [], mode: 'notFound' })
        } else {
          this.setData({ profile: null, searchResults: list, mode: 'list' })
        }
      })
      .finally(() => this.setData({ loading: false }))
  },

  tapUser(e: WechatMiniprogram.CustomEvent) {
    const id = e.currentTarget.dataset.id as number
    this.setData({ keyword: String(id) })
    this.searchById(String(id))
  },
})
