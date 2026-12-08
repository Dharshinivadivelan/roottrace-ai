from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from ingestion.log_schema import LogEntry


@pytest.fixture
def valid_log():
    return {
        "timestamp": "2026-12-08T10:00:00Z",
        "trace_id": "trace-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed"
    }


def test_valid_log(valid_log):
    log = LogEntry(**valid_log)

    assert log.trace_id == "trace-001"
    assert log.service == "database-service"
    assert log.level == "ERROR"
    assert log.message == "Database connection failed"


@pytest.mark.parametrize("level", ["INFO", "WARNING", "ERROR"])
def test_valid_severity_levels(valid_log, level):
    valid_log["level"] = level

    log = LogEntry(**valid_log)

    assert log.level == level


@pytest.mark.parametrize(
    "raw_level, expected",
    [
        ("info", "INFO"),
        ("Warning", "WARNING"),
        (" error ", "ERROR")
    ]
)
def test_severity_normalization(valid_log, raw_level, expected):
    valid_log["level"] = raw_level

    log = LogEntry(**valid_log)

    assert log.level == expected


@pytest.mark.parametrize("level", ["UNKNOWN", "DEBUG", ""])
def test_invalid_severity(valid_log, level):
    valid_log["level"] = level

    with pytest.raises(ValidationError):
        LogEntry(**valid_log)


def test_timezone_normalization(valid_log):
    valid_log["timestamp"] = "2026-12-08T15:30:00+05:30"

    log = LogEntry(**valid_log)

    assert log.timestamp == datetime(
        2026, 12, 8, 10, 0, 0,
        tzinfo=timezone.utc
    )

    assert log.timestamp.tzinfo == timezone.utc


def test_missing_timezone(valid_log):
    valid_log["timestamp"] = "2026-12-08T10:00:00"

    with pytest.raises(
        ValidationError,
        match="Timestamp must include timezone information"
    ):
        LogEntry(**valid_log)


def test_invalid_timestamp(valid_log):
    valid_log["timestamp"] = "invalid-date"

    with pytest.raises(ValidationError):
        LogEntry(**valid_log)


def test_missing_trace_id(valid_log):
    del valid_log["trace_id"]

    log = LogEntry(**valid_log)

    assert log.trace_id is None


def test_null_trace_id(valid_log):
    valid_log["trace_id"] = None

    log = LogEntry(**valid_log)

    assert log.trace_id is None


@pytest.mark.parametrize(
    "field",
    ["trace_id", "service", "message"]
)
def test_empty_fields(valid_log, field):
    valid_log[field] = ""

    with pytest.raises(ValidationError):
        LogEntry(**valid_log)


@pytest.mark.parametrize(
    "field",
    ["trace_id", "service", "message"]
)
def test_whitespace_only_fields(valid_log, field):
    valid_log[field] = "   "

    with pytest.raises(ValidationError):
        LogEntry(**valid_log)


def test_whitespace_normalization(valid_log):
    valid_log["service"] = "  database-service  "
    valid_log["message"] = "  Connection failed  "
    valid_log["trace_id"] = "  trace-001  "

    log = LogEntry(**valid_log)

    assert log.service == "database-service"
    assert log.message == "Connection failed"
    assert log.trace_id == "trace-001"


@pytest.mark.parametrize(
    "field",
    ["timestamp", "service", "level", "message"]
)
def test_missing_required_fields(valid_log, field):
    del valid_log[field]

    with pytest.raises(ValidationError):
        LogEntry(**valid_log)


def test_unexpected_field(valid_log):
    valid_log["unknown_field"] = "test"

    with pytest.raises(ValidationError):
        LogEntry(**valid_log)


@pytest.mark.parametrize(
    "field, maximum_length",
    [
        ("trace_id", 128),
        ("service", 100),
        ("message", 10000)
    ]
)
def test_maximum_field_length(valid_log, field, maximum_length):
    valid_log[field] = "a" * maximum_length

    log = LogEntry(**valid_log)

    assert len(getattr(log, field)) == maximum_length


@pytest.mark.parametrize(
    "field, maximum_length",
    [
        ("trace_id", 128),
        ("service", 100),
        ("message", 10000)
    ]
)
def test_excessive_field_length(valid_log, field, maximum_length):
    valid_log[field] = "a" * (maximum_length + 1)

    with pytest.raises(ValidationError):
        LogEntry(**valid_log)


def test_json_serialization(valid_log):
    log = LogEntry(**valid_log)

    result = log.model_dump(mode="json")

    assert isinstance(result, dict)
    assert isinstance(result["timestamp"], str)

    assert set(result.keys()) == {
        "timestamp",
        "trace_id",
        "service",
        "level",
        "message"
    }
