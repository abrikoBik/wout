import { profileKey } from './storage'
const TOKEN_KEY = 'wout_auth_token_v1'
const API_BASE = import.meta.env.VITE_API_URL || ''

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAuthToken(token) {
  try {
    localStorage.removeItem(profileKey)
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  } catch (e) {
    console.error('Failed to persist token:', e)
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, auth = true } = options
  const finalHeaders = { ...headers }

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getAuthToken()
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    signal: globalThis.AbortSignal?.timeout?.(method === 'GET' ? 5000 : 15000),
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 204) {
    return null
  }

  let data = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      if (res.ok) throw new Error('Сервер не подтвердил операцию')
      data = { error: text }
    }
  }

  if (!res.ok) {
    const msg = data?.error || `Ошибка сервера (${res.status})`
    throw new ApiError(res.status, msg)
  }

  return data
}
