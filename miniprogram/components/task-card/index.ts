// 任务卡片 · 广场（square）与我的（mine）两种形态复用
import { categoryOfTask } from '../../utils/category'
import { deadlineText, distanceText, isNewTask, moneyText, STATUS } from '../../utils/util'

interface IActionItem {
  key: string
  label: string
  primary: boolean
}

Component({
  properties: {
    task: { type: Object, value: {} },
    mode: { type: String, value: 'square' },
    index: { type: Number, value: 0 },
  },

  data: {
    card: {
      emoji: '🌈',
      tint: 'orange',
      chip: { text: '待接单', type: 'blue' },
      budget: '0',
      distance: '校内',
      deadline: '尽快',
      avatars: [] as string[],
      avatarTip: '',
      actions: [] as IActionItem[],
    },
  },

  observers: {
    'task, mode'(this: any) {
      this.buildCard()
    },
  },

  methods: {
    buildCard(this: any) {
      const t = (this.data.task || {}) as ITask
      const mode = this.data.mode
      const cat = categoryOfTask(t.tags)

      // 状态 chip：急单 > 新发布 > 常规状态
      let chip = { text: '待接单', type: 'blue' }
      if (Number(t.status) === 0) {
        if (Number(t.is_urgent) === 1) chip = { text: '🔥 急单', type: 'red' }
        else if (isNewTask(t.created_at)) chip = { text: '新发布', type: 'green' }
        else chip = { text: '待接单', type: 'blue' }
      } else {
        const s = STATUS[Number(t.status)]
        chip = s ? { text: s.text, type: s.type } : { text: '未知', type: 'gray' }
      }

      // 接单人头像堆叠
      const avatars: string[] = []
      if (t.receiver_avatar) avatars.push(t.receiver_avatar)
      if (t.publisher_avatar && avatars.length < 3) avatars.push(t.publisher_avatar)

      // 操作按钮
      const actions: IActionItem[] = []
      if (mode === 'square') {
        actions.push(
          Number(t.status) === 0
            ? { key: 'accept', label: '去接单', primary: true }
            : { key: 'detail', label: '查看', primary: false }
        )
      } else {
        if (Number(t.status) === 0) {
          actions.push({ key: 'edit', label: '编辑', primary: false })
          actions.push({ key: 'offline', label: '下架', primary: false })
        } else if (Number(t.status) === 4 || Number(t.status) === 5) {
          actions.push({ key: 'republish', label: '再次发布', primary: true })
        } else {
          actions.push({ key: 'detail', label: '查看', primary: false })
        }
      }

      this.setData({
        card: {
          emoji: cat.emoji,
          tint: cat.tint,
          chip,
          budget: moneyText(t.budget),
          distance: distanceText(t.distance_km),
          deadline: deadlineText(t.deadline),
          avatars,
          avatarTip: avatars.length ? '已有 ' + Math.max(1, avatars.length) + ' 人参与' : '',
          actions,
        },
      })
    },

    onTap() {
      this.triggerEvent('tap', { task: this.data.task })
    },

    onAction(e: WechatMiniprogram.CustomEvent) {
      const key = e.currentTarget.dataset.key as string
      this.triggerEvent('action', { key, task: this.data.task })
    },
  },
})
