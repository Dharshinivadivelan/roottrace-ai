from datetime import datetime, timezone
from uuid import uuid4


def generate_trace_id():
    return uuid4().hex


def generate_log(service, level, message, trace_id=None, timestamp=None):

    if timestamp is None:
        timestamp = datetime.now(timezone.utc)

    return {
        "timestamp": timestamp.isoformat(),
        "trace_id": trace_id,
        "service": service,
        "level": level,
        "message": message
    }