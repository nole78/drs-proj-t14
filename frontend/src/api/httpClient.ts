import type { ApiResponse } from '../dtos/api'
import { tokenStorage } from '../utils/tokenStorage'

const API_URL = import.meta.env.VITE_API_URL

// Thrown for every response that is not 2xx. `body` is the parsed response
// (JSON or text), because some error responses still carry data (e.g. health 503).
export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, body: unknown, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return null
  const isJson = res.headers.get('Content-Type')?.includes('application/json')
  return isJson ? res.json() : res.text()
}

function errorMessage(res: Response, body: unknown): string {
  if (body && typeof body === 'object') {
    const { message, error } = body as { message?: unknown; error?: unknown }
    if (typeof message === 'string') return message
    if (typeof error === 'string') return error
  }
  return res.statusText || `HTTP ${res.status}`
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = tokenStorage.get()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  // FormData (a file upload) goes as it is: the browser sets the multipart Content-Type with its boundary
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  const res = await fetch(API_URL + path, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })
  const parsed = await parseBody(res)

  if (!res.ok) {
    // The token we sent is expired or blacklisted: end the session.
    // Without a token, 401 is a normal answer (e.g. wrong password on login).
    if (res.status === 401 && token) tokenStorage.clear()
    throw new ApiError(res.status, parsed, errorMessage(res, parsed))
  }
  return (parsed as ApiResponse<T> | null)?.data as T
}

// Returns the content of `data` from the response body
export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}
