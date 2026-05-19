const API_BASE = '/api'

// 从本地存储获取会话令牌
function getSessionToken(): string | null {
  return localStorage.getItem('rpow_session')
}

// 通用API请求封装
async function api(path: string, options: RequestInit = {}) {
  const token = getSessionToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { 'X-Session-Token': token } : {}),
    ...(options.headers as Record<string, string> || {}),
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: '未知错误' }))
    throw new Error(err.error || `HTTP ${res.status}`)
  }

  return res.json()
}

// 认证相关接口
export const auth = {
  login: (email: string) => api('/auth/login', { method: 'POST', body: JSON.stringify({ email }) }),
  verify: (session_token: string) => api('/auth/verify', { method: 'POST', body: JSON.stringify({ session_token }) }),
}

// 挖矿挑战接口
export const challenge = {
  get: () => api('/challenge', { method: 'POST' }),
}

// 铸造接口
export const mint = {
  submit: (challenge_id: string, nonce: string) =>
    api('/mint', { method: 'POST', body: JSON.stringify({ challenge_id, nonce }) }),
}

// 钱包接口
export const wallet = {
  get: () => api('/wallet'),
}

// 转账接口
export const send = {
  transfer: (to_email: string, amount: string) =>
    api('/send', { method: 'POST', body: JSON.stringify({ to_email, amount }) }),
}

// 账本接口
export const ledger = {
  get: (limit = 50, offset = 0) => api(`/ledger?limit=${limit}&offset=${offset}`),
}

// 统计接口
export const stats = {
  get: () => api('/stats'),
}
