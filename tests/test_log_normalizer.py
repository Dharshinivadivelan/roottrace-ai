from copy import deepcopy
from datetime import datetime

import pytest
from pydantic import ValidationError

from ingestion.log_normalizer import normalize_log


@pytest.fixture
def valid_log():
    return {
        "timestamp": "2026-12-08T10:00:00Z",
        "trace_id": "trace-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed"
    }


def test_standard_log(valid_log):
    result = normalize_log(valid_log)

    assert result["service"] == "database-service"
    assert result["level"] == "ERROR"
    assert result["trace_id"] == "trace-001"


def test_alternative_field_names():
    raw_log = {
        "time": "2026-12-08T15:30:00+05:30",
        "traceId": "trace-001",
        "service_name": "database-service",
        "severity": "error",
        "msg": "Database connection failed"
    }

    result = normalize_log(raw_log)

    assert result == {
        "timestamp": "2026-12-08T10:00:00+00:00",
        "trace_id": "trace-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed"
    }


@pytest.mark.parametrize(
    "standard_field, alias",
    [
        ("timestamp", "time"),
        ("timestamp", "@timestamp"),
        ("trace_id", "traceId"),
        ("trace_id", "traceID"),
        ("service", "service_name"),
        ("service", "serviceName"),
        ("level", "severity"),
        ("level", "log_level"),
        ("message", "msg"),
        ("message", "log_message")
    ]
)
def test_field_aliases(valid_log, standard_field, alias):
    expected = normalize_log(valid_log)

    valid_log[alias] = valid_log.pop(standard_field)

    assert normalize_log(valid_log) == expected


@pytest.mark.parametrize(
    "raw_level, expected",
    [
        ("INFO", "INFO"),
        ("INFORMATION", "INFO"),
        ("WARN", "WARNING"),
        ("WARNING", "WARNING"),
        ("ERR", "ERROR"),
        ("ERROR", "ERROR"),
        ("CRITICAL", "ERROR"),
        ("FATAL", "ERROR")
    ]
)
def test_severity_mapping(valid_log, raw_level, expected):
    valid_log["level"] = raw_level

    result = normalize_log(valid_log)

    assert result["level"] == expected


def test_lowercase_severity(valid_log):
    valid_log["level"] = "error"

    assert normalize_log(valid_log)["level"] == "ERROR"


def test_severity_whitespace(valid_log):
    valid_log["level"] = "  warn  "

    assert normalize_log(valid_log)["level"] == "WARNING"


def test_timezone_conversion(valid_log):
    valid_log["timestamp"] = "2026-12-08T15:30:00+05:30"

    result = normalize_log(valid_log)

    assert result["timestamp"] == "2026-12-08T10:00:00+00:00"


def test_missing_trace_id(valid_log):
    del valid_log["trace_id"]

    assert normalize_log(valid_log)["trace_id"] is None


def test_null_trace_id(valid_log):
    valid_log["trace_id"] = None

    assert normalize_log(valid_log)["trace_id"] is None


@pytest.mark.parametrize(
    "alias, value, standard_field",
    [
        ("service_name", "payment-service", "service"),
        ("severity", "INFO", "level"),
        ("traceId", "trace-002", "trace_id"),
        ("msg", "Different message", "message"),
        ("time", "2026-12-08T11:00:00Z", "timestamp")
    ]
)
def test_conflicting_alias_values(
    valid_log, alias, value, standard_field
):
    valid_log[alias] = value

    with pytest.raises(
        ValueError,
        match=f"Conflicting values for field: {standard_field}"
    ):
        normalize_log(valid_log)


def test_identical_alias_values(valid_log):
    valid_log["service_name"] = valid_log["service"]

    result = normalize_log(valid_log)

    assert result["service"] == "database-service"


def test_unknown_metadata_discarded(valid_log):
    valid_log["hostname"] = "server-01"
    valid_log["environment"] = "production"
    valid_log["region"] = "india"

    result = normalize_log(valid_log)

    assert "hostname" not in result
    assert "environment" not in result
    assert "region" not in result


@pytest.mark.parametrize(
    "field",
    ["timestamp", "service", "level", "message"]
)
def test_missing_required_fields(valid_log, field):
    del valid_log[field]

    with pytest.raises(ValidationError):
        normalize_log(valid_log)


@pytest.mark.parametrize(
    "invalid_input",
    ["raw log message", None, 123, [], True]
)
def test_invalid_input_types(invalid_input):
    with pytest.raises(
        TypeError,
        match="Log entry must be a dictionary"
    ):
        normalize_log(invalid_input)


@pytest.mark.parametrize(
    "level",
    ["DEBUG", "TRACE", "UNKNOWN", ""]
)
def test_unsupported_severity(valid_log, level):
    valid_log["level"] = level

    with pytest.raises(ValidationError):
        normalize_log(valid_log)


def test_invalid_timestamp(valid_log):
    valid_log["timestamp"] = "invalid-date"

    with pytest.raises(ValidationError):
        normalize_log(valid_log)


def test_missing_timezone(valid_log):
    valid_log["timestamp"] = "2026-12-08T10:00:00"

    with pytest.raises(ValidationError):
        normalize_log(valid_log)


def test_empty_service(valid_log):
    valid_log["service"] = "   "

    with pytest.raises(ValidationError):
        normalize_log(valid_log)


def test_input_not_modified(valid_log):
    original = deepcopy(valid_log)

    normalize_log(valid_log)

    assert valid_log == original


def test_output_structure(valid_log):
    result = normalize_log(valid_log)

    assert set(result.keys()) == {
        "timestamp",
        "trace_id",
        "service",
        "level",
        "message"
    }


def test_timestamp_compatibility(valid_log):
    result = normalize_log(valid_log)

    parsed = datetime.fromisoformat(result["timestamp"])

    assert parsed.tzinfo is not None


def test_normalization_idempotency(valid_log):
    first_result = normalize_log(valid_log)
    second_result = normalize_log(first_result)

    assert first_result == second_result


def test_empty_dictionary():
    with pytest.raises(ValidationError):
        normalize_log({})
