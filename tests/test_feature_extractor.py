import pytest

from copy import deepcopy

from ml.feature_extractor import (
    extract_trace_features,
    extract_dataset_features,
)

from simulator.scenario_registry import execute_scenario
from simulator.dataset_generator import generate_mixed_dataset


def create_log(
    timestamp,
    service="api-gateway",
    level="INFO",
    message="Request processed",
    trace_id="trace-001",
):
    return {
        "timestamp": timestamp,
        "trace_id": trace_id,
        "service": service,
        "level": level,
        "message": message,
    }


@pytest.fixture
def sample_logs():
    return [
        create_log(
            "2026-12-08T10:00:00Z",
            "api-gateway",
            "INFO",
            "Request received",
        ),
        create_log(
            "2026-12-08T10:00:01Z",
            "order-service",
            "INFO",
            "Processing order",
        ),
        create_log(
            "2026-12-08T10:00:03Z",
            "database-service",
            "ERROR",
            "Database connection failed",
        ),
        create_log(
            "2026-12-08T10:00:04Z",
            "order-service",
            "ERROR",
            "Order processing failed",
        ),
        create_log(
            "2026-12-08T10:00:05Z",
            "api-gateway",
            "ERROR",
            "HTTP 503 Service Unavailable",
        ),
    ]


def test_trace_id(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.trace_id == "trace-001"


def test_log_count(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.log_count == 5


def test_duration_calculation(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.duration_ms == 5000.0


def test_service_count(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.service_count == 3


def test_severity_counts(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.info_count == 2
    assert features.warning_count == 0
    assert features.error_count == 3


def test_error_ratio(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.error_ratio == pytest.approx(0.6)


def test_warning_ratio(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.warning_ratio == 0.0


def test_warning_count_and_ratio(sample_logs):
    sample_logs[1]["level"] = "WARNING"

    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.warning_count == 1
    assert features.warning_ratio == pytest.approx(0.2)
    assert features.info_count == 1


def test_service_transition_count(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.service_transition_count == 4


def test_maximum_event_gap(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.max_event_gap_ms == 2000.0


def test_average_event_gap(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.avg_event_gap_ms == 1250.0


def test_unique_message_ratio(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.unique_message_ratio == 1.0


def test_repeated_message_ratio(sample_logs):
    for log in sample_logs:
        log["message"] = "Connection retry"

    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.unique_message_ratio == pytest.approx(0.2)


def test_same_service_has_no_transitions(sample_logs):
    for log in sample_logs:
        log["service"] = "database-service"

    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert features.service_count == 1
    assert features.service_transition_count == 0


def test_unordered_logs(sample_logs):
    ordered_features = extract_trace_features(
        "trace-001", sample_logs
    )

    reversed_features = extract_trace_features(
        "trace-001", list(reversed(sample_logs))
    )

    assert ordered_features == reversed_features


def test_original_logs_not_modified(sample_logs):
    original_logs = deepcopy(sample_logs)

    extract_trace_features(
        "trace-001", sample_logs
    )

    assert sample_logs == original_logs


def test_single_event_trace():
    logs = [
        create_log("2026-12-08T10:00:00Z")
    ]

    features = extract_trace_features(
        "trace-001", logs
    )

    assert features.log_count == 1
    assert features.duration_ms == 0.0
    assert features.max_event_gap_ms == 0.0
    assert features.avg_event_gap_ms == 0.0
    assert features.service_transition_count == 0


def test_identical_timestamps():
    logs = [
        create_log("2026-12-08T10:00:00Z"),
        create_log("2026-12-08T10:00:00Z"),
    ]

    features = extract_trace_features(
        "trace-001", logs
    )

    assert features.duration_ms == 0.0
    assert features.max_event_gap_ms == 0.0
    assert features.avg_event_gap_ms == 0.0


def test_millisecond_precision():
    logs = [
        create_log("2026-12-08T10:00:00.100Z"),
        create_log("2026-12-08T10:00:00.350Z"),
    ]

    features = extract_trace_features(
        "trace-001", logs
    )

    assert features.duration_ms == pytest.approx(250.0)
    assert features.max_event_gap_ms == pytest.approx(250.0)


def test_timezone_aware_calculation():
    logs = [
        create_log("2026-12-08T10:00:00Z"),
        create_log("2026-12-08T15:30:02+05:30"),
    ]

    features = extract_trace_features(
        "trace-001", logs
    )

    assert features.duration_ms == 2000.0


def test_naive_timestamp_rejected():
    logs = [
        create_log("2026-12-08T10:00:00")
    ]

    with pytest.raises(ValueError):
        extract_trace_features("trace-001", logs)


def test_invalid_timestamp_rejected():
    logs = [
        create_log("invalid-timestamp")
    ]

    with pytest.raises(ValueError):
        extract_trace_features("trace-001", logs)


def test_empty_trace_rejected():
    with pytest.raises(ValueError):
        extract_trace_features("trace-001", [])


@pytest.mark.parametrize(
    "trace_id",
    ["", "   ", None, 123],
)
def test_invalid_trace_id(trace_id, sample_logs):
    with pytest.raises(ValueError):
        extract_trace_features(trace_id, sample_logs)


def test_mismatched_trace_id(sample_logs):
    sample_logs[0]["trace_id"] = "different-trace"

    with pytest.raises(ValueError):
        extract_trace_features(
            "trace-001", sample_logs
        )


def test_unsupported_severity_rejected(sample_logs):
    sample_logs[0]["level"] = "DEBUG"

    with pytest.raises(ValueError):
        extract_trace_features(
            "trace-001", sample_logs
        )


def test_feature_vector_length(sample_logs):
    features = extract_trace_features(
        "trace-001", sample_logs
    )

    assert len(features.to_feature_vector()) == 12


def test_empty_dataset():
    assert extract_dataset_features([]) == []


def test_single_event_trace_excluded():
    logs = [
        create_log("2026-12-08T10:00:00Z")
    ]

    assert extract_dataset_features(logs) == []


def test_single_event_trace_explicitly_included():
    logs = [
        create_log("2026-12-08T10:00:00Z")
    ]

    features = extract_dataset_features(
        logs,
        min_log_count=1,
    )

    assert len(features) == 1
    assert features[0].log_count == 1


def test_uncorrelated_logs_excluded():
    logs = [
        create_log(
            "2026-12-08T10:00:00Z",
            trace_id=None,
        ),
        create_log(
            "2026-12-08T10:00:01Z",
            trace_id=None,
        ),
    ]

    assert extract_dataset_features(logs) == []


def test_multiple_correlated_traces(sample_logs):
    second_trace = [
        create_log(
            "2026-12-08T11:00:00Z",
            trace_id="trace-002",
        ),
        create_log(
            "2026-12-08T11:00:01Z",
            trace_id="trace-002",
        ),
    ]

    features = extract_dataset_features(
        sample_logs + second_trace
    )

    assert len(features) == 2

    assert {
        item.trace_id for item in features
    } == {"trace-001", "trace-002"}


def test_custom_minimum_log_count(sample_logs):
    features = extract_dataset_features(
        sample_logs,
        min_log_count=6,
    )

    assert features == []


@pytest.mark.parametrize(
    "min_log_count",
    [0, -1, 1.5, "2", True, None],
)
def test_invalid_minimum_log_count(min_log_count):
    with pytest.raises(ValueError):
        extract_dataset_features(
            [],
            min_log_count=min_log_count,
        )


@pytest.mark.parametrize(
    "scenario",
    [
        "database_failure",
        "payment_failure",
        "api_timeout",
        "authentication_failure",
        "successful_request",
    ],
)
def test_simulator_integration(scenario):
    logs = execute_scenario(scenario)

    features = extract_dataset_features(logs)

    assert len(features) == 1
    assert features[0].log_count == len(logs)
    assert len(features[0].to_feature_vector()) == 12


def test_mixed_dataset_integration():
    logs = generate_mixed_dataset(
        scenario_name="database_failure",
        noise_count=20,
    )

    features = extract_dataset_features(logs)

    assert len(logs) == 25
    assert len(features) == 1
    assert features[0].log_count == 5
    assert features[0].error_count == 3