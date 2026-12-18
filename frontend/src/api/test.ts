import type { UserDTO } from '../dtos/user'
import { ApiError, api } from './httpClient'

// TEMPORARY: backend connectivity test, remove together with /api/test (see docs/decisions.md)
export async function getTestUsers(): Promise<UserDTO[]> {
  try {
    return await api.get<UserDTO[]>('/api/test')
  } catch (error) {
    // The test route answers 404 when the users table is empty
    if (error instanceof ApiError && error.status === 404) return []
    throw error
  }
}
