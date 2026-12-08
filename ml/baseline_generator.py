from datetime import datetime, timedelta, timezone
from random import Random

from simulator.log_generator import generate_log


BASELINE_VERSION = "1.0.0"


NORMAL_WORKFLOWS = {
    "authentication": {
        "services": [
            "api-gateway",
            "auth-service",
            "user-service",
            "database-service",
            "auth-service",
            "api-gateway",
        ],
        "duration_range": (100, 500),
        "messages": [
            "Authentication request received",
            "Validating credentials",
            "Retrieving user information",
            "User record retrieved",
            "Authentication successful",
            "Response returned successfully",
        ],
    },

    "product_search": {
        "services": [
            "api-gateway",
            "product-service",
            "cache-service",
            "database-service",
            "product-service",
            "api-gateway",
        ],
        "duration_range": (150, 800),
        "messages": [
            "Product search request received",
            "Processing search query",
            "Checking product cache",
            "Product records retrieved",
            "Search results prepared",
            "Response returned successfully",
        ],
    },

    "order_processing": {
        "services": [
            "api-gateway",
            "order-service",
            "inventory-service",
            "database-service",
            "order-service",
            "notification-service",
            "api-gateway",
        ],
        "duration_range": (300, 1500),
        "messages": [
            "Order request received",
            "Processing order details",
            "Inventory availability confirmed",
            "Order record saved",
            "Order successfully created",
            "Confirmation notification queued",
            "Response returned successfully",
        ],
    },

    "payment_processing": {
        "services": [
            "api-gateway",
            "payment-service",
            "fraud-service",
            "payment-gateway",
            "database-service",
            "payment-service",
            "api-gateway",
        ],
        "duration_range": (400, 2000),
        "messages": [
            "Payment request received",
            "Validating payment details",
            "Fraud verification completed",
            "Payment authorized",
            "Transaction record saved",
            "Payment successfully processed",
            "Response returned successfully",
        ],
    },

    "report_generation": {
        "services": [
            "api-gateway",
            "report-service",
            "database-service",
            "analytics-service",
            "storage-service",
            "report-service",
            "api-gateway",
        ],
        "duration_range": (1000, 5000),
        "messages": [
            "Report request received",
            "Preparing report parameters",
            "Report data retrieved",
            "Analytics processing completed",
            "Report file stored",
            "Report generation completed",
            "Response returned successfully",
        ],
    },

    "file_upload": {
        "services": [
            "api-gateway",
            "upload-service",
            "validation-service",
            "storage-service",
            "database-service",
            "upload-service",
            "api-gateway",
        ],
        "duration_range": (500, 3000),
        "messages": [
            "File upload request received",
            "Processing uploaded file",
            "File validation completed",
            "File stored successfully",
            "File metadata saved",
            "Upload completed successfully",
            "Response returned successfully",
        ],
    },
}


OPTIONAL_INFO_MESSAGES = [
    "Processing request context",
    "Intermediate operation completed",
    "Resource availability confirmed",
    "Processing request context",
    "Request metadata validated",
]


NORMAL_WARNING_MESSAGES = [
    "Cache miss resolved using primary data source",
    "Optional metadata unavailable; default value used",
    "Connection pool approaching preferred threshold",
    "Non-critical operation retried successfully",
    "Temporary resource contention resolved",
]


def generate_normal_trace(
    workflow: str,
    start_time: datetime,
    rng: Random,
) -> list[dict]:
    """
    Generate one synthetic normal application trace.
    """

    if workflow not in NORMAL_WORKFLOWS:
        raise ValueError(
            f"Unsupported normal workflow: {workflow}"
        )

    if start_time.utcoffset() is None:
        raise ValueError(
            "Start time must be timezone-aware"
        )

    config = NORMAL_WORKFLOWS[workflow]

    services = config["services"]
    messages = config["messages"]

    minimum_duration, maximum_duration = (
        config["duration_range"]
    )

    duration_ms = rng.uniform(
        minimum_duration,
        maximum_duration,
    )

    trace_id = f"{rng.getrandbits(128):032x}"

    events = []

    # Generate the standard workflow events
    for service, message in zip(services, messages):
        events.append({
            "service": service,
            "level": "INFO",
            "message": message,
        })

    # Add optional informational events
    additional_event_count = rng.randint(0, 4)

    for _ in range(additional_event_count):

        position = rng.randint(
            1,
            len(events) - 1,
        )

        events.insert(
            position,
            {
                "service": events[position - 1]["service"],
                "level": "INFO",
                "message": rng.choice(
                    OPTIONAL_INFO_MESSAGES
                ),
            },
        )

    # Occasionally include a harmless warning
    if rng.random() < 0.20:

        position = rng.randint(
            1,
            len(events) - 1,
        )

        events.insert(
            position,
            {
                "service": events[position - 1]["service"],
                "level": "WARNING",
                "message": rng.choice(
                    NORMAL_WARNING_MESSAGES
                ),
            },
        )

    # Generate randomized event gaps
    gap_weights = [
        rng.uniform(0.3, 2.0)
        for _ in range(len(events) - 1)
    ]

    total_weight = sum(gap_weights)

    event_offsets = [0.0]

    cumulative_weight = 0.0

    for weight in gap_weights:

        cumulative_weight += weight

        offset_ms = (
            cumulative_weight
            / total_weight
        ) * duration_ms

        event_offsets.append(offset_ms)

    # Generate structured application logs
    logs = []

    for event, offset_ms in zip(events, event_offsets):

        timestamp = start_time + timedelta(
            milliseconds=offset_ms
        )

        log = generate_log(
            service=event["service"],
            level=event["level"],
            message=event["message"],
            trace_id=trace_id,
            timestamp=timestamp,
        )

        logs.append(log)

    return logs


def generate_baseline_dataset(
    trace_count: int = 1000,
    seed: int = 42,
    history_days: int = 30,
    reference_time: datetime | None = None,
) -> list[dict]:
    """
    Generate a reproducible historical dataset
    containing synthetic normal application traces.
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

    maximum_duration_ms = max(
        config["duration_range"][1]
        for config in NORMAL_WORKFLOWS.values()
    )

    history_seconds = (
        history_days * 86400
        - maximum_duration_ms / 1000
    )

    workflow_names = list(NORMAL_WORKFLOWS)

    dataset = []

    for _ in range(trace_count):

        workflow = rng.choice(workflow_names)

        random_offset = rng.uniform(
            0,
            history_seconds,
        )

        start_time = history_start + timedelta(
            seconds=random_offset
        )

        trace_logs = generate_normal_trace(
            workflow=workflow,
            start_time=start_time,
            rng=rng,
        )

        dataset.extend(trace_logs)

    dataset.sort(
        key=lambda log: datetime.fromisoformat(
            log["timestamp"]
        )
    )

    return dataset