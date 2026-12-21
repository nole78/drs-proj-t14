import { ApiError } from "../api/httpClient";

export function getFieldErrors(error: unknown): Record<string, string> {
    if (!(error instanceof ApiError) || !error.body || typeof error.body !== 'object') return {}
    const { fields } = error.body as { fields?: Record<string, string> }
    return fields ?? {}
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.status === 0 ? 'Server nije dostupan' : error.message
  return 'Došlo je do greške'
}
