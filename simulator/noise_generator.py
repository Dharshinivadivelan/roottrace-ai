from random import choice, uniform
from datetime import datetime, timezone, timedelta

from simulator.log_generator import generate_log, generate_trace_id


BACKGROUND_EVENTS = [
    ("cache-service", "INFO", "Cache refreshed successfully"),
    ("auth-service", "INFO", "User session validated"),
    ("monitoring-service", "INFO", "Health check completed"),
    ("notification-service", "INFO", "Email notification delivered"),
    ("worker-service", "INFO", "Background job completed"),
    ("database-service", "INFO", "Database connection pool healthy"),
    ("cache-service", "WARNING", "Cache miss detected"),
    ("worker-service", "WARNING", "Background job delayed"),
    ("api-gateway", "INFO", "Request completed successfully"),
    ("inventory-service", "INFO", "Inventory synchronized")
]


def generate_background_noise(
    count: int = 10,
    start_time: datetime | None = None,
    end_time: datetime | None = None
) -> list[dict]:

    if count < 0:
        raise ValueError("Log count cannot be negative")

    if end_time is None:
        end_time = datetime.now(timezone.utc)

    if start_time is None:
        start_time = end_time - timedelta(seconds=10)

    if start_time > end_time:
        raise ValueError("Start time cannot be after end time")

    total_seconds = (end_time - start_time).total_seconds()

    logs = []

    for _ in range(count):
        service, level, message = choice(BACKGROUND_EVENTS)

        random_offset = uniform(0, total_seconds)

        timestamp = start_time + timedelta(
            seconds=random_offset
        )

        logs.append(
            generate_log(
                service,
                level,
                message,
                trace_id=generate_trace_id(),
                timestamp=timestamp
            )
        )

    return sorted(logs, key=lambda log: log["timestamp"])