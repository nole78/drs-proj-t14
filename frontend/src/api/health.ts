import type { ApiResponse } from '../dtos/api'
import type { HealthDTO } from '../dtos/health'
import { ApiError, api } from './httpClient'

// null: the backend has not checked the services yet
export async function getHealth(): Promise<HealthDTO | null> {
  try {
    return await api.get<HealthDTO>('/api/health/')
  } catch (error) {
    // 503 still carries the status of each service
    if (error instanceof ApiError && error.status === 503) {
      return (error.body as ApiResponse<HealthDTO | null>).data
    }
    throw error
  }
}
