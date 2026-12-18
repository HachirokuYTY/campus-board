// 横滑分类导航 · 圆形浅色底 + emoji，选中放大并描边
Component({
  properties: {
    list: { type: Array, value: [] as any[] },
    active: { type: String, value: '' },
  },

  data: {
    intoView: '',
  },

  observers: {
    'list, active'(list: { value: string }[], active: string) {
      if (!list || !list.length) return
      const idx = Math.max(0, list.findIndex(c => c.value === active))
      this.setData({ intoView: 'cat-' + idx })
    },
  },

  methods: {
    onTap(e: WechatMiniprogram.CustomEvent) {
      const value = e.currentTarget.dataset.value as string
      if (value === this.data.active) return
      this.triggerEvent('change', { value })
    },
  },
})
