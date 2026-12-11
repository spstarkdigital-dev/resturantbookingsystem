const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000/api/v1'

export type AuthUser = {
  id: string
  name: string
  email: string | null
  phone: string | null
  role: 'admin' | 'staff' | 'customer'
}

export function getToken(): string | null {
  return localStorage.getItem('seatflow_token')
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem('seatflow_token', token)
  else localStorage.removeItem('seatflow_token')
}

export function getUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('seatflow_user')
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

export function setUser(user: AuthUser | null) {
  if (user) localStorage.setItem('seatflow_user', JSON.stringify(user))
  else localStorage.removeItem('seatflow_user')
}

export function clearAuth() {
  setToken(null)
  setUser(null)
}

export function homeForRole(role: AuthUser['role']): string {
  if (role === 'customer') return '/book'
  return '/dashboard'
}

export async function api<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (options.auth !== false) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      message = body.message
        ? Array.isArray(body.message)
          ? body.message.join(', ')
          : body.message
        : message
    } catch {
      /* ignore */
    }
    throw new Error(message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export async function apiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/health`, { method: 'GET' })
    return res.ok
  } catch {
    return false
  }
}

/** Authenticated download (CSV/binary). Triggers browser save. */
export async function apiDownload(path: string, fallbackName: string) {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API_URL}${path}`, { headers })
  if (!res.ok) {
    let message = `Download failed (${res.status})`
    try {
      const body = await res.json()
      message = body.message
        ? Array.isArray(body.message)
          ? body.message.join(', ')
          : body.message
        : message
    } catch {
      /* ignore */
    }
    throw new Error(message)
  }
  const blob = await res.blob()
  const cd = res.headers.get('Content-Disposition') || ''
  const match = /filename="?([^"]+)"?/i.exec(cd)
  const name = match?.[1] || fallbackName
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
