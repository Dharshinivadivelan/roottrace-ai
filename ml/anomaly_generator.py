from datetime import datetime, timedelta, timezone
from random import Random

from ml.baseline_generator import (
    NORMAL_WORKFLOWS,
    generate_normal_trace,
)


ANOMALY_GENERATOR_VERSION = "1.0.0"


ANOMALY_TYPES = (
    "silent_latency",
    "excessive_retries",
    "error_burst",
    "warning_spike",
    "service_explosion",
    "event_gap_spike",
    "abnormally_short_trace",
)


def stretch_timeline(
    logs: list[dict],
    factor: float,
) -> None:
    """
    Increase or decrease the duration of a trace.
    """

    start_time = datetime.fromisoformat(
        logs[0]["timestamp"]
    )

    for log in logs:

        original_time = datetime.fromisoformat(
            log["timestamp"]
        )

        original_offset = original_time - start_time

        new_time = (
            start_time
            + original_offset * factor
        )

        log["timestamp"] = new_time.isoformat()


def redistribute_timestamps(
    logs: list[dict],
    start_time: datetime,
    duration_ms: float,
) -> None:
    """
    Redistribute events across a specified duration.
    """

    interval_ms = (
        duration_ms / (len(logs) - 1)
        if len(logs) > 1
        else 0.0
    )

    for index, log in enumerate(logs):

        timestamp = start_time + timedelta(
            milliseconds=index * interval_ms
        )

        log["timestamp"] = timestamp.isoformat()


def generate_anomalous_trace(
    workflow: str,
    anomaly_type: str,
    start_time: datetime,
    rng: Random,
) -> dict:
    """
    Generate an abnormal application trace
    with a separate ground truth label.
    """

    if anomaly_type not in ANOMALY_TYPES:
        raise ValueError(
            f"Unsupported anomaly type: {anomaly_type}"
        )

    logs = generate_normal_trace(
        workflow=workflow,
        start_time=start_time,
        rng=rng,
    )

    trace_id = logs[0]["trace_id"]

    original_start = datetime.fromisoformat(
        logs[0]["timestamp"]
    )

    original_end = datetime.fromisoformat(
        logs[-1]["timestamp"]
    )

    original_duration_ms = (
        original_end - original_start
    ).total_seconds() * 1000

    # 1. Silent latency anomaly
    if anomaly_type == "silent_latency":

        factor = rng.uniform(4.0, 12.0)

        stretch_timeline(logs, factor)

        for log in logs:
            log["level"] = "INFO"

    # 2. Excessive retries
    elif anomaly_type == "excessive_retries":

        retry_count = rng.randint(8, 25)

        position = rng.randint(
            1,
            len(logs) - 2,
        )

        target_service = logs[position]["service"]

        retry_logs = []

        for _ in range(retry_count):

            retry_logs.append({
                "timestamp": logs[position]["timestamp"],
                "trace_id": trace_id,
                "service": target_service,
                "level": "INFO",
                "message": "Retrying application operation",
            })

        logs[position:position] = retry_logs

        redistribute_timestamps(
            logs,
            original_start,
            original_duration_ms * rng.uniform(1.5, 4.0),
        )

    # 3. Error burst
    elif anomaly_type == "error_burst":

        error_count = rng.randint(
            2,
            len(logs) - 2,
        )

        positions = rng.sample(
            range(1, len(logs) - 1),
            error_count,
        )

        error_messages = [
            "Operation failed",
            "Connection timeout",
            "Resource exhausted",
            "Service request failed",
            "Internal processing error",
        ]

        for position in positions:

            logs[position]["level"] = "ERROR"

            logs[position]["message"] = rng.choice(
                error_messages
            )

        logs[-1]["level"] = "ERROR"

        logs[-1]["message"] = (
            "HTTP 500 Internal Server Error"
        )

    # 4. Warning spike
    elif anomaly_type == "warning_spike":

        warning_count = rng.randint(
            3,
            len(logs) - 2,
        )

        positions = rng.sample(
            range(1, len(logs) - 1),
            warning_count,
        )

        warning_messages = [
            "High latency detected",
            "Resource utilization elevated",
            "Repeated operation delay",
            "Connection pool nearing capacity",
            "Temporary resource contention",
        ]

        for position in positions:

            logs[position]["level"] = "WARNING"

            logs[position]["message"] = rng.choice(
                warning_messages
            )

    # 5. Unexpected additional services
    elif anomaly_type == "service_explosion":

        extra_service_count = rng.randint(5, 12)

        extra_logs = []

        for index in range(extra_service_count):

            extra_logs.append({
                "timestamp": logs[1]["timestamp"],
                "trace_id": trace_id,
                "service": f"auxiliary-service-{index + 1}",
                "level": "INFO",
                "message": "Additional service operation completed",
            })

        position = rng.randint(
            1,
            len(logs) - 1,
        )

        logs[position:position] = extra_logs

        redistribute_timestamps(
            logs,
            original_start,
            original_duration_ms * rng.uniform(1.0, 2.0),
        )

    # 6. Sudden event gap spike
    elif anomaly_type == "event_gap_spike":

        position = rng.randint(
            1,
            len(logs) - 1,
        )

        delay_ms = (
            original_duration_ms
            * rng.uniform(3.0, 10.0)
        )

        for index in range(position, len(logs)):

            timestamp = datetime.fromisoformat(
                logs[index]["timestamp"]
            )

            timestamp += timedelta(
                milliseconds=delay_ms
            )

            logs[index]["timestamp"] = (
                timestamp.isoformat()
            )

        for log in logs:
            log["level"] = "INFO"

    # 7. Abnormally short trace duration
    elif anomaly_type == "abnormally_short_trace":

        factor = rng.uniform(0.01, 0.08)

        stretch_timeline(logs, factor)

        for log in logs:
            log["level"] = "INFO"

    return {
        "trace_id": trace_id,
        "workflow": workflow,
        "label": 1,
        "anomaly_type": anomaly_type,
        "logs": logs,
    }


def generate_anomaly_dataset(
    trace_count: int = 700,
    seed: int = 99,
    history_days: int = 30,
    reference_time: datetime | None = None,
) -> list[dict]:
    """
    Generate a reproducible labelled anomaly dataset.

    Anomaly categories are distributed approximately
    equally across the generated traces.
    """

    if (
        isinstance(trace_count, bool)
        or not isinstance(trace_count, int)
        or trace_count < 1
    ):
        raise ValueError(
            "Trace count must be a positive integer"
        )

    if (
        isinstance(history_days, bool)
        or not isinstance(history_days, int)
        or history_days < 1
    ):
        raise ValueError(
            "History days must be a positive integer"
        )

    rng = Random(seed)

    if reference_time is None:

        reference_time = datetime(
            2026, 1, 1,
            tzinfo=timezone.utc,
        )

    if reference_time.utcoffset() is None:
        raise ValueError(
            "Reference time must be timezone-aware"
        )

    reference_time = reference_time.astimezone(
        timezone.utc
    )

    history_start = reference_time - timedelta(
        days=history_days
    )

    # Reserve sufficient time for extended traces
    history_seconds = (
        history_days * 86400 - 120
    )

    workflow_names = list(NORMAL_WORKFLOWS)

    dataset = []

    for index in range(trace_count):

        workflow = rng.choice(workflow_names)

        anomaly_type = ANOMALY_TYPES[
            index % len(ANOMALY_TYPES)
        ]

        random_offset = rng.uniform(
            0,
            history_seconds,
        )

        start_time = history_start + timedelta(
            seconds=random_offset
        )

        anomaly = generate_anomalous_trace(
            workflow=workflow,
            anomaly_type=anomaly_type,
            start_time=start_time,
            rng=rng,
        )

        dataset.append(anomaly)

    rng.shuffle(dataset)

    return dataset
    