from ingestion.log_schema import LogEntry


FIELD_ALIASES = {
    "timestamp": ("timestamp", "time", "@timestamp"),
    "trace_id": ("trace_id", "traceId", "traceID"),
    "service": ("service", "service_name", "serviceName"),
    "level": ("level", "severity", "log_level"),
    "message": ("message", "msg", "log_message")
}


SEVERITY_ALIASES = {
    "INFO": "INFO",
    "INFORMATION": "INFO",
    "WARN": "WARNING",
    "WARNING": "WARNING",
    "ERR": "ERROR",
    "ERROR": "ERROR",
    "CRITICAL": "ERROR",
    "FATAL": "ERROR"
}


def normalize_log(raw_log: dict) -> dict:

    if not isinstance(raw_log, dict):
        raise TypeError("Log entry must be a dictionary")

    normalized = {}

    for standard_field, aliases in FIELD_ALIASES.items():

        matched_fields = [
            alias for alias in aliases
            if alias in raw_log
        ]

        if not matched_fields:
            continue

        first_value = raw_log[matched_fields[0]]

        if any(
            raw_log[field] != first_value
            for field in matched_fields[1:]
        ):
            raise ValueError(
                f"Conflicting values for field: {standard_field}"
            )

        normalized[standard_field] = first_value

    if isinstance(normalized.get("level"), str):

        severity = normalized["level"].strip().upper()

        normalized["level"] = SEVERITY_ALIASES.get(
            severity,
            severity
        )

    validated_log = LogEntry.model_validate(normalized)

    result = validated_log.model_dump()

    result["timestamp"] = validated_log.timestamp.isoformat()

    return result
    