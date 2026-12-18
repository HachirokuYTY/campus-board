// 胶囊搜索框 · 占位热词轮播 + 可选筛选入口
Component({
  properties: {
    value: { type: String, value: '' },
    hints: { type: Array, value: [] as string[] },
    showFilter: { type: Boolean, value: false },
  },

  data: {
    inner: '',
    hintIndex: 0,
    focused: false,
  },

  observers: {
    value(v: string) {
      if (v !== this.data.inner) this.setData({ inner: v || '' })
    },
  },

  lifetimes: {
    attached(this: any) {
      this.startRotate()
    },
    detached(this: any) {
      this.stopRotate()
    },
  },

  pageLifetimes: {
    show(this: any) {
      this.startRotate()
    },
    hide(this: any) {
      this.stopRotate()
    },
  },

  methods: {
    startRotate(this: any) {
      this.stopRotate()
      const hints = (this.data.hints || []) as string[]
      if (hints.length < 2) return
      this._timer = setInterval(() => {
        this.setData({ hintIndex: (this.data.hintIndex + 1) % hints.length })
      }, 3200)
    },

    stopRotate(this: any) {
      if (this._timer) {
        clearInterval(this._timer)
        this._timer = null
      }
    },

    onInput(e: WechatMiniprogram.Input) {
      const value = e.detail.value
      this.setData({ inner: value })
      this.triggerEvent('input', { value })
    },

    onConfirm(e: WechatMiniprogram.Input) {
      this.triggerEvent('search', { value: e.detail.value })
    },

    onClear() {
      this.setData({ inner: '' })
      this.triggerEvent('input', { value: '' })
      this.triggerEvent('search', { value: '' })
    },

    onFocus() {
      this.setData({ focused: true })
    },

    onBlur() {
      this.setData({ focused: false })
    },

    onFilter() {
      this.triggerEvent('filter')
    },
  },
})
