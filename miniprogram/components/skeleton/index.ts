// 骨架屏 · variant: card（任务卡） / grid（双列商品）
Component({
  properties: {
    variant: { type: String, value: 'card' },
    rows: { type: Number, value: 3 },
  },

  data: {
    list: [] as number[],
  },

  observers: {
    rows(n: number) {
      const count = Math.max(1, Number(n) || 3)
      this.setData({ list: Array.from({ length: count }, (_, i) => i) })
    },
  },

  lifetimes: {
    attached() {
      const count = Math.max(1, Number(this.data.rows) || 3)
      this.setData({ list: Array.from({ length: count }, (_, i) => i) })
    },
  },
})
