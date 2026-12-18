// Must match backend/src/dtos/health_dto.py
export type ServiceStatusDTO = {
  running: boolean
  latency_ms: number | null
  error: string | null
}

export type HealthDTO = {
  database: ServiceStatusDTO
  redis: ServiceStatusDTO
  checked_at: string
}
