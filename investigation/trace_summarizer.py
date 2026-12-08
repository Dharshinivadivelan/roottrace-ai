from datetime import datetime


def summarize_trace(trace_id: str, logs: list[dict]) -> dict:

    if not logs:
        raise ValueError("Trace logs cannot be empty")

    timestamps = [
        datetime.fromisoformat(log["timestamp"])
        for log in logs
    ]

    start_time = min(timestamps)
    end_time = max(timestamps)

    duration_ms = round(
        (end_time - start_time).total_seconds() * 1000,
        2
    )

    services = list(dict.fromkeys(
        log["service"] for log in logs
    ))

    info_count = sum(
        log["level"] == "INFO" for log in logs
    )

    warning_count = sum(
        log["level"] == "WARNING" for log in logs
    )

    error_count = sum(
        log["level"] == "ERROR" for log in logs
    )

    if error_count > 0:
        status = "FAILED"

    elif warning_count > 0:
        status = "WARNING"

    else:
        status = "HEALTHY"

    return {
        "trace_id": trace_id,
        "start_time": start_time.isoformat(),
        "end_time": end_time.isoformat(),
        "duration_ms": duration_ms,
        "total_logs": len(logs),
        "services": services,
        "service_count": len(services),
        "info_count": info_count,
        "warning_count": warning_count,
        "error_count": error_count,
        "status": status
    }
