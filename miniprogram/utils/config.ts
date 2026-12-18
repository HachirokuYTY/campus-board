// 填入发布服务器的 HTTPS 域名，例如 https://campus.example.org。
export const API_ORIGIN = ''

export function resolveBaseUrl(isDevtools: boolean): string {
  return API_ORIGIN || (isDevtools ? 'http://127.0.0.1:3000' : '')
}
