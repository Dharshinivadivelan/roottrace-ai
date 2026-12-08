import pytest

from pydantic import ValidationError

from ml.feature_schema import (
    TraceFeatures,
    FEATURE_NAMES,
    FEATURE_SCHEMA_VERSION,
)


def create_valid_features():
    return {
        "trace_id": "trace-001",
        "duration_ms": 4000.0,
        "log_count": 5,
        "service_count": 3,
        "info_count": 2,
        "warning_count": 1,
        "error_count": 2,
        "error_ratio": 0.4,
        "warning_ratio": 0.2,
        "service_transition_count": 4,
        "max_event_gap_ms": 1500.0,
        "avg_event_gap_ms": 1000.0,
        "unique_message_ratio": 0.8,
    }


def test_valid_feature_schema():
    features = TraceFeatures(**create_valid_features())

    assert features.trace_id == "trace-001"
    assert features.log_count == 5
    assert features.duration_ms == 4000.0


def test_feature_schema_version():
    assert FEATURE_SCHEMA_VERSION == "1.0.0"


def test_feature_count():
    assert len(FEATURE_NAMES) == 12


def test_feature_names_are_unique():
    assert len(set(FEATURE_NAMES)) == len(FEATURE_NAMES)


def test_trace_id_not_in_feature_names():
    assert "trace_id" not in FEATURE_NAMES


def test_feature_vector_length():
    features = TraceFeatures(**create_valid_features())

    assert len(features.to_feature_vector()) == 12


def test_feature_vector_order():
    features = TraceFeatures(**create_valid_features())

    assert features.to_feature_vector() == [
        4000.0,
        5.0,
        3.0,
        2.0,
        1.0,
        2.0,
        0.4,
        0.2,
        4.0,
        1500.0,
        1000.0,
        0.8,
    ]


def test_feature_vector_contains_only_floats():
    features = TraceFeatures(**create_valid_features())

    assert all(
        isinstance(value, float)
        for value in features.to_feature_vector()
    )


def test_feature_dictionary():
    features = TraceFeatures(**create_valid_features())

    result = features.to_feature_dict()

    assert tuple(result.keys()) == FEATURE_NAMES
    assert "trace_id" not in result
    assert result["log_count"] == 5


@pytest.mark.parametrize(
    "field,value",
    [
        ("trace_id", ""),
        ("trace_id", "a" * 129),
        ("duration_ms", -1),
        ("log_count", 0),
        ("service_count", 0),
        ("info_count", -1),
        ("warning_count", -1),
        ("error_count", -1),
        ("error_ratio", -0.1),
        ("error_ratio", 1.1),
        ("warning_ratio", -0.1),
        ("warning_ratio", 1.1),
        ("service_transition_count", -1),
        ("max_event_gap_ms", -1),
        ("avg_event_gap_ms", -1),
        ("unique_message_ratio", 0),
        ("unique_message_ratio", 1.1),
    ],
)
def test_invalid_feature_values(field, value):
    data = create_valid_features()
    data[field] = value

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_inconsistent_severity_counts():
    data = create_valid_features()
    data["error_count"] = 5

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_service_count_exceeds_log_count():
    data = create_valid_features()
    data["service_count"] = 6

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_invalid_service_transition_count():
    data = create_valid_features()
    data["service_transition_count"] = 5

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_inconsistent_error_ratio():
    data = create_valid_features()
    data["error_ratio"] = 0.8

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_inconsistent_warning_ratio():
    data = create_valid_features()
    data["warning_ratio"] = 0.5

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_average_gap_exceeds_maximum_gap():
    data = create_valid_features()
    data["avg_event_gap_ms"] = 2000.0

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_maximum_gap_exceeds_duration():
    data = create_valid_features()
    data["max_event_gap_ms"] = 5000.0

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_inconsistent_average_event_gap():
    data = create_valid_features()
    data["avg_event_gap_ms"] = 500.0

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_unexpected_feature_rejected():
    data = create_valid_features()
    data["unknown_feature"] = 100

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


@pytest.mark.parametrize(
    "value",
    [
        float("nan"),
        float("inf"),
        float("-inf"),
    ],
)
def test_non_finite_values_rejected(value):
    data = create_valid_features()
    data["duration_ms"] = value

    with pytest.raises(ValidationError):
        TraceFeatures(**data)


def test_feature_schema_is_immutable():
    features = TraceFeatures(**create_valid_features())

    with pytest.raises(ValidationError):
        features.log_count = 100


def test_valid_single_event_features():
    features = TraceFeatures(
        trace_id="single-001",
        duration_ms=0.0,
        log_count=1,
        service_count=1,
        info_count=1,
        warning_count=0,
        error_count=0,
        error_ratio=0.0,
        warning_ratio=0.0,
        service_transition_count=0,
        max_event_gap_ms=0.0,
        avg_event_gap_ms=0.0,
        unique_message_ratio=1.0,
    )

    assert features.log_count == 1
    assert features.duration_ms == 0.0


def test_invalid_single_event_duration():
    data = {
        "trace_id": "single-001",
        "duration_ms": 100.0,
        "log_count": 1,
        "service_count": 1,
        "info_count": 1,
        "warning_count": 0,
        "error_count": 0,
        "error_ratio": 0.0,
        "warning_ratio": 0.0,
        "service_transition_count": 0,
        "max_event_gap_ms": 0.0,
        "avg_event_gap_ms": 0.0,
        "unique_message_ratio": 1.0,
    }

    with pytest.raises(ValidationError):
        TraceFeatures(**data)