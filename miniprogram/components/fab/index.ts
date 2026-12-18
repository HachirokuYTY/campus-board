// 呼吸悬浮按钮
Component({
  properties: {
    text: { type: String, value: '+ 发布委托' },
    bottom: { type: Number, value: 180 },
  },

  methods: {
    onTap() {
      this.triggerEvent('tap')
    },
  },
})
