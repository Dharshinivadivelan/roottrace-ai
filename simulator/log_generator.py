from datetime import datetime, timezone


def generate_log(service, level, message):
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "service": service,
        "level": level,
        "message": message
    }