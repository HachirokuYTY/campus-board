import themeBehavior from '../../behaviors/theme'
import { request, BASE_URL } from '../../utils/request'

Page({
  behaviors: [themeBehavior],
  data: {
    images: [] as string[],
    title: '',
    description: '',
    price: '',
    categories: ['教材书籍', '数码电子', '生活用品', '运动户外', '服饰鞋包', '其他'],
    activeCategory: '',
    conditionOptions: [
      { level: 1, name: '全新' },
      { level: 2, name: '几乎全新' },
      { level: 3, name: '轻微使用' },
      { level: 4, name: '明显使用' },
      { level: 0, name: '自定义' },
    ],
    conditionLevel: 3,
    conditionCustom: '',
    submitting: false,
  },

  // 选择图片
  chooseImage() {
    const remain = 9 - this.data.images.length
    if (remain <= 0) {
      wx.showToast({ title: '最多上传9张', icon: 'none' })
      return
    }
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      success: res => {
        res.tempFiles.forEach(f => this.uploadImage(f.tempFilePath))
      },
    })
  },

  // 上传单张图片
  uploadImage(filePath: string) {
    wx.showLoading({ title: '上传中...' })
    wx.uploadFile({
      url: BASE_URL + '/api/upload',
      filePath,
      name: 'file',
      header: { 'Authorization': 'Bearer ' + (wx.getStorageSync('token') || '') },
      success: res => {
        try {
          const data = JSON.parse(res.data)
          if (data.code === 0) {
            this.setData({ images: this.data.images.concat([data.data.url]) })
          } else {
            wx.showToast({ title: '上传失败', icon: 'none' })
          }
        } catch (e) {
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      },
      fail: () => wx.showToast({ title: '上传失败', icon: 'none' }),
      complete: () => wx.hideLoading(),
    })
  },

  removeImage(e: WechatMiniprogram.CustomEvent) {
    const idx = e.currentTarget.dataset.idx as number
    const images = this.data.images.slice()
    images.splice(idx, 1)
    this.setData({ images })
  },

  onInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ [e.currentTarget.dataset.field as string]: e.detail.value as string } as any)
  },

  onCategory(e: WechatMiniprogram.CustomEvent) {
    this.setData({ activeCategory: e.currentTarget.dataset.cat as string })
  },

  onCondition(e: WechatMiniprogram.CustomEvent) {
    this.setData({ conditionLevel: Number(e.currentTarget.dataset.level) })
  },

  onCustomInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ conditionCustom: e.detail.value as string })
  },

  submit() {
    const { images, title, description, price, activeCategory, conditionLevel, conditionCustom } = this.data
    if (images.length === 0) {
      wx.showToast({ title: '请上传至少一张图片', icon: 'none' })
      return
    }
    if (!title.trim()) {
      wx.showToast({ title: '请填写物品名称', icon: 'none' })
      return
    }
    if (!description.trim()) {
      wx.showToast({ title: '请填写描述', icon: 'none' })
      return
    }
    if (!price || Number(price) <= 0) {
      wx.showToast({ title: '请填写有效价格', icon: 'none' })
      return
    }
    if (!activeCategory) {
      wx.showToast({ title: '请选择分类', icon: 'none' })
      return
    }
    if (conditionLevel === 0 && !conditionCustom.trim()) {
      wx.showToast({ title: '请填写自定义成色', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    request({
      url: '/api/items',
      method: 'POST',
      data: {
        title, description, price: Number(price),
        category: activeCategory, condition_level: conditionLevel,
        condition_custom: conditionLevel === 0 ? conditionCustom : '',
        images: images.join(','),
      },
    }).then(() => {
      wx.showToast({ title: '发布成功', icon: 'success' })
      setTimeout(() => wx.switchTab({ url: '/pages/items/items' }), 1200)
    }).finally(() => this.setData({ submitting: false }))
  },
})
