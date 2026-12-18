import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'

interface ITagOption {
  name: string
  selected: boolean
}

Page({
  behaviors: [themeBehavior],
  data: {
    title: '',
    description: '',
    budget: '',
    location: '',
    tagOptions: [
      { name: '取快递', selected: false },
      { name: '代买', selected: false },
      { name: '打印', selected: false },
      { name: '跑腿', selected: false },
      { name: '借还', selected: false },
      { name: '其他', selected: false },
    ] as ITagOption[],
    submitting: false,
  },

  onInput(e: WechatMiniprogram.CustomEvent) {
    const field = e.currentTarget.dataset.field as string
    const value = e.detail.value as string
    this.setData({ [field]: value } as any)
  },

  toggleTag(e: WechatMiniprogram.CustomEvent) {
    const name = e.currentTarget.dataset.tag as string
    const tagOptions = this.data.tagOptions.map(t => ({
      name: t.name,
      selected: t.name === name ? !t.selected : t.selected,
    }))
    this.setData({ tagOptions })
  },

  submit() {
    const { title, description, budget, tagOptions, location } = this.data
    if (!title.trim()) {
      wx.showToast({ title: '请填写标题', icon: 'none' })
      return
    }
    if (!description.trim()) {
      wx.showToast({ title: '请填写描述', icon: 'none' })
      return
    }
    if (!Number.isInteger(Number(budget)) || Number(budget) < 1 || Number(budget) > 100) {
      wx.showToast({ title: '请输入 1 至 100 的整数积分', icon: 'none' })
      return
    }
    const tags = tagOptions.filter(t => t.selected).map(t => t.name).join(',')

    this.setData({ submitting: true })
    request({
      url: '/api/tasks',
      method: 'POST',
      data: { title, description, budget: Number(budget), tags, location },
    }).then(() => {
      wx.showToast({ title: '已提交，等待审核', icon: 'success' })
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 1200)
    }).finally(() => this.setData({ submitting: false }))
  },
})
