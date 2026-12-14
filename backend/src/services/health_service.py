import threading
from datetime import datetime, timezone
import time
from sqlalchemy import text
from dtos import HealthDTO
from dtos import ServiceStatusDTO
from persistence import db, redis_client

_latest: HealthDTO | None = None # in memory health container

def get_health() -> HealthDTO | None:
    return _latest

def _check(name, ping) -> ServiceStatusDTO:
    start = time.perf_counter()
    try:
        ping()
    except Exception as e:
        print(f"[health] {name} DOWN: {e}", flush=True)
        return ServiceStatusDTO(error=type(e).__name__, running=False)
    latency = round((time.perf_counter() - start) * 1000, 1)
    print(f"[health] {name} UP ({latency} ms)", flush=True)
    return ServiceStatusDTO(latency_ms=latency, running=True)


def check_health():
    global _latest
    _latest = HealthDTO(
        database= _check("database", lambda: db.session.execute(text("SELECT 1"))),
        redis= _check("redis", redis_client.ping),
        checked_at= datetime.now(timezone.utc).isoformat(),
    )

def start_health_service(app):
    def run():
        while True:
            try:
                with app.app_context():
                    check_health()
            except Exception as e:
                app.logger.error(f"[error] HEALTH CHECK FAILED: {e}")
            time.sleep(app.config["HEALTHCHECK_INTERVAL_MS"] / 1000)

    threading.Thread(target=run, daemon=True).start()