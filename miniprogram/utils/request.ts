import { resolveBaseUrl } from './config'

function detectDevtoolsPlatform(): boolean {
  try {
    return wx.getSystemInfoSync().platform === 'devtools'
  } catch (e) {
    return false
  }
}

export const BASE_URL = resolveBaseUrl(detectDevtoolsPlatform())

export interface ApiResult<T = any> {
  code: number
  message?: string
  data?: T
}

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, any>
}

export function request<T = any>(options: RequestOptions): Promise<ApiResult<T>> {
  return new Promise((resolve, reject) => {
    if (!BASE_URL) {
      wx.showToast({ title: '服务地址尚未配置', icon: 'none' })
      reject(new Error('API_ORIGIN is required'))
      return
    }
    const token = wx.getStorageSync('token')
    wx.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      timeout: 10000,
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? 'Bearer ' + token : '',
      },
      success(res) {
        const body = res.data as ApiResult<T>
        if (body && body.code === 0) {
          resolve(body)
        } else if (res.statusCode === 401 && options.url !== '/api/auth/login') {
          wx.removeStorageSync('token')
          wx.removeStorageSync('user')
          getApp<IAppOption>().globalData.userInfo = null
          const pages = getCurrentPages()
          if (pages[pages.length - 1]?.route !== 'pages/login/login') {
            wx.navigateTo({ url: '/pages/login/login' })
          }
          reject(body)
        } else {
          wx.showToast({ title: (body && body.message) || '请求失败', icon: 'none' })
          reject(body)
        }
      },
      fail(err) {
        const detail = (err && (err as any).errMsg) || ''
        console.warn('[request] fail', BASE_URL + options.url, detail)
        if (detail.indexOf('domain list') >= 0) {
          wx.showToast({ title: '域名未校验：请在手机右上角打开调试模式后重进', icon: 'none', duration: 4000 })
        } else {
          wx.showToast({ title: '网络错误：' + (detail || '请检查后端是否启动'), icon: 'none', duration: 4000 })
        }
        reject(err)
      },
    })
  })
}
