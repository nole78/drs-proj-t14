from dataclasses import dataclass

@dataclass(frozen=True)
class ServiceStatusDTO:
    running: bool
    latency_ms: float | None = None
    error: str | None = None

@dataclass(frozen=True)
class HealthDTO:
    database: ServiceStatusDTO
    redis: ServiceStatusDTO
    checked_at: str