// ============================================================
// 页面主题 Behavior：向页面注入 themeClass 并同步原生导航栏
// 用法：Page({ behaviors: [themeBehavior], ... })
//       根节点 <view class="page {{themeClass}}">
// ============================================================
import { syncPageTheme } from '../utils/theme'

const pageTheme = {
  data: {
    themeClass: 'theme-follow',
  },

  methods: {
    // 重新计算主题 class；设置页切换主题后也会调用
    syncTheme() {
      syncPageTheme(this)
    },
  },

  onLoad() {
    ;(this as any).syncTheme()
  },

  onShow() {
    ;(this as any).syncTheme()
  },
}

export default Behavior(pageTheme)
