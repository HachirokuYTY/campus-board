/// <reference path="./types/index.d.ts" />

// ===== 全局业务类型定义 =====

// 用户信息
interface IUserInfo {
  id: number
  openid: string
  nickname: string
  avatar: string
  real_name: string
  student_no: string
  school: string
  department: string
  signature?: string
  verified: number
  balance: number
  rating: number
  growth: number
  member_level: number
  role: number
}

// 任务
interface ITask {
  id: number
  publisher_id: number
  receiver_id: number | null
  title: string
  description: string
  budget: number
  tags: string
  location: string
  status: number
  deadline?: string | null
  is_urgent?: number
  lng?: number | null
  lat?: number | null
  distance_km?: number | null
  finished_at: string | null
  created_at: string
  publisher_name?: string
  publisher_avatar?: string
  publisher_school?: string
  receiver_name?: string
  receiver_avatar?: string
  receiver_school?: string
  reviews?: IReview[]
  tagList?: string[]
  createdText?: string
}

// 评价
interface IReview {
  id: number
  task_id: number
  reviewer_id: number
  reviewee_id: number
  rating: number
  content: string
  created_at: string
  reviewer_name?: string
}

// 聊天消息
interface IChatMessage {
  id: number
  task_id: number
  from_user: number
  to_user: number
  content: string
  type: number
  created_at: string
}

// 咨询会话（发布者查看）
interface IChatSession {
  from_user: number
  nickname: string
  avatar: string
  last_time: string
  last_content: string
}

// 会员信息
interface IMemberInfo {
  growth: number
  member_level: number
  levelName: string
  nextGrowth: number
  progress: number
  department: string
  badge_count: number
  story_count: number
}

// 勋章
interface IBadge {
  id: number
  name: string
  icon: string
  description: string
  condition_type: string
  condition_value: number
  earned: number
  earned_at: string | null
}

// 故事
interface IStory {
  id: number
  user_id: number
  title: string
  content: string
  images: string
  likes: number
  views: number
  created_at: string
  author_name?: string
  author_avatar?: string
  comment_count?: number
  comments?: IStoryComment[]
}

// 故事评论
interface IStoryComment {
  id: number
  story_id: number
  user_id: number
  content: string
  created_at: string
  author_name?: string
  author_avatar?: string
}

// 院系活力榜
interface IRankItem {
  department: string
  total: number
  members: number
}

// 闲置物品
interface IItem {
  id: number
  user_id: number
  title: string
  description: string
  price: number
  original_price?: number | null
  favorite_count?: number
  category: string
  condition_level: number
  condition_custom: string
  images: string
  status: number
  views: number
  created_at: string
  seller_name?: string
  seller_avatar?: string
  seller_school?: string
  condition_text?: string
  imageList?: string[]
  createdText?: string
}

// 应用实例
interface IAppOption {
  globalData: {
    userInfo: IUserInfo | null
  }
  fetchUserInfo(): void
}
