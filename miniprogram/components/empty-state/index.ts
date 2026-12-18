// 空状态 · 纸箱小猫插画（emoji 占位）+ 俏皮文案 + 渐变引导按钮
Component({
  properties: {
    emoji: { type: String, value: '🐱' },
    title: { type: String, value: '这里还空空的' },
    desc: { type: String, value: '' },
    actionText: { type: String, value: '' },
    actionKey: { type: String, value: 'default' },
  },

  methods: {
    onAction() {
      this.triggerEvent('action', { key: this.data.actionKey })
    },
  },
})
