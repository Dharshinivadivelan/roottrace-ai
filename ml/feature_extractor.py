from datetime import datetime
from collections import Counter

from ml.feature_schema import TraceFeatures
from investigation.trace_correlator import correlate_traces


def extract_trace_features(
    trace_id: str,
    logs: list[dict]
) -> TraceFeatures:
    """
    Extract numerical machine learning features
    from a single correlated application trace.

    Expects normalized structured application logs.
    """

    if not isinstance(trace_id, str) or not trace_id.strip():
        raise ValueError("Trace ID cannot be empty")

    if not logs:
        raise ValueError("Cannot extract features from an empty trace")

    if any(log.get("trace_id") != trace_id for log in logs):
        raise ValueError("All logs must belong to the same trace")

    # Parse timestamps and sort logs chronologically
    timestamped_logs = [
        (
            datetime.fromisoformat(log["timestamp"]),
            log
        )
        for log in logs
    ]

    if any(
        timestamp.utcoffset() is None
        for timestamp, _ in timestamped_logs
    ):
        raise ValueError("Log timestamps must be timezone-aware")

    timestamped_logs.sort(key=lambda item: item[0])

    timestamps = [
        timestamp
        for timestamp, _ in timestamped_logs
    ]

    sorted_logs = [
        log
        for _, log in timestamped_logs
    ]

    # Basic trace statistics
    log_count = len(sorted_logs)

    services = [
        log["service"]
        for log in sorted_logs
    ]

    service_count = len(set(services))

    # Calculate trace duration
    duration_ms = (
        timestamps[-1] - timestamps[0]
    ).total_seconds() * 1000

    # Count severity levels
    severity_counts = Counter(
        log["level"]
        for log in sorted_logs
    )

    info_count = severity_counts.get("INFO", 0)
    warning_count = severity_counts.get("WARNING", 0)
    error_count = severity_counts.get("ERROR", 0)

    # Calculate severity ratios
    error_ratio = error_count / log_count
    warning_ratio = warning_count / log_count

    # Calculate service transitions
    service_transition_count = sum(
        services[index] != services[index - 1]
        for index in range(1, log_count)
    )

    # Calculate gaps between consecutive events
    event_gaps = [
        (
            timestamps[index] - timestamps[index - 1]
        ).total_seconds() * 1000
        for index in range(1, log_count)
    ]

    max_event_gap_ms = (
        max(event_gaps)
        if event_gaps
        else 0.0
    )

    avg_event_gap_ms = (
        duration_ms / (log_count - 1)
        if log_count > 1
        else 0.0
    )

    # Calculate unique message ratio
    unique_messages = {
        log["message"]
        for log in sorted_logs
    }

    unique_message_ratio = (
        len(unique_messages) / log_count
    )

    # Validate and return extracted features
    return TraceFeatures(
        trace_id=trace_id,
        duration_ms=duration_ms,
        log_count=log_count,
        service_count=service_count,
        info_count=info_count,
        warning_count=warning_count,
        error_count=error_count,
        error_ratio=error_ratio,
        warning_ratio=warning_ratio,
        service_transition_count=service_transition_count,
        max_event_gap_ms=max_event_gap_ms,
        avg_event_gap_ms=avg_event_gap_ms,
        unique_message_ratio=unique_message_ratio,
    )


def extract_dataset_features(
    logs: list[dict],
    min_log_count: int = 2
) -> list[TraceFeatures]:
    """
    Extract machine learning features from all
    eligible correlated traces in a log dataset.

    Single-event traces are excluded by default.
    """

    if (
        isinstance(min_log_count, bool)
        or not isinstance(min_log_count, int)
        or min_log_count < 1
    ):
        raise ValueError(
            "Minimum log count must be a positive integer"
        )

    correlated_traces = correlate_traces(logs)

    extracted_features = []

    for trace_id, trace_logs in correlated_traces.items():

        if len(trace_logs) < min_log_count:
            continue

        features = extract_trace_features(
            trace_id=trace_id,
            logs=trace_logs
        )

        extracted_features.append(features)

    return extracted_features