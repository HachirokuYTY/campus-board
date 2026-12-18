// 分段控制器 · 白底胶囊容器 + 橙色滑块弹性跟随
Component({
  properties: {
    options: { type: Array, value: [] as { label: string; value: string }[] },
    active: { type: String, value: '' },
  },

  data: {
    index: 0,
    count: 0,
  },

  observers: {
    'options, active'(options: { value: string }[], active: string) {
      const list = options || []
      const idx = list.findIndex(o => o.value === active)
      this.setData({
        count: list.length,
        index: idx >= 0 ? idx : 0,
      })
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
