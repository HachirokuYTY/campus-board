import themeBehavior from '../../behaviors/theme'
import { request } from '../../utils/request'
import { formatTime } from '../../utils/util'

Page({
  behaviors: [themeBehavior],
  data: {
    id: '',
    story: null as IStory | null,
    commentContent: '',
  },

  onLoad(options: Record<string, string | undefined>) {
    this.setData({ id: options.id || '' })
  },

  onShow() {
    this.fetch()
  },

  fetch() {
    request<IStory>({ url: '/api/stories/' + this.data.id }).then(res => {
      const story = res.data as IStory
      ;(story as any).createdText = formatTime(story.created_at)
      story.comments = story.comments || []
      this.setData({ story })
    })
  },

  like() {
    request({ url: '/api/stories/' + this.data.id + '/like', method: 'POST' }).then(() => this.fetch())
  },

  onCommentInput(e: WechatMiniprogram.CustomEvent) {
    this.setData({ commentContent: e.detail.value as string })
  },

  submitComment() {
    const content = this.data.commentContent.trim()
    if (!content) return
    request({ url: '/api/stories/' + this.data.id + '/comment', method: 'POST', data: { content } }).then(() => {
      this.setData({ commentContent: '' })
      this.fetch()
    })
  },
})
