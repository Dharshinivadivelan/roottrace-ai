from copy import deepcopy
from datetime import datetime
from uuid import UUID

import pytest

from ingestion.ingestion_engine import ingest_logs, MAX_BATCH_SIZE
from simulator.scenario_registry import execute_scenario
from simulator.noise_generator import generate_background_noise


@pytest.fixture
def valid_log():
    return {
        "timestamp": "2026-12-08T10:00:00Z",
        "trace_id": "trace-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed"
    }


def test_single_valid_log(valid_log):
    result = ingest_logs([valid_log])

    assert result["summary"]["status"] == "SUCCESS"
    assert result["summary"]["accepted_logs"] == 1
    assert result["summary"]["rejected_logs"] == 0


@pytest.mark.parametrize(
    "scenario",
    [
        "database_failure",
        "payment_failure",
        "api_timeout",
        "authentication_failure",
        "successful_request"
    ]
)
def test_simulator_compatibility(scenario):
    logs = execute_scenario(scenario)

    result = ingest_logs(logs)

    assert result["summary"]["status"] == "SUCCESS"
    assert result["summary"]["accepted_logs"] == len(logs)
    assert result["summary"]["rejected_logs"] == 0


def test_partial_success(valid_log):
    result = ingest_logs([valid_log, {}, "invalid"])

    assert result["summary"]["status"] == "PARTIAL_SUCCESS"
    assert result["summary"]["accepted_logs"] == 1
    assert result["summary"]["rejected_logs"] == 2


def test_all_invalid_logs():
    result = ingest_logs([{}, None, "invalid"])

    assert result["summary"]["status"] == "REJECTED"
    assert result["summary"]["accepted_logs"] == 0
    assert result["summary"]["rejected_logs"] == 3


def test_empty_batch():
    result = ingest_logs([])

    assert result["summary"]["status"] == "EMPTY_BATCH"
    assert result["summary"]["total_received"] == 0
    assert result["summary"]["acceptance_rate"] == 0.0
    assert result["valid_logs"] == []
    assert result["rejected_logs"] == []


def test_schema_validation_error():
    result = ingest_logs([{}])

    error = result["rejected_logs"][0]

    assert error["index"] == 0
    assert error["error_type"] == "SCHEMA_VALIDATION_ERROR"
    assert len(error["errors"]) > 0


def test_invalid_log_type():
    result = ingest_logs(["invalid log"])

    error = result["rejected_logs"][0]

    assert error["error_type"] == "INVALID_LOG_TYPE"


def test_normalization_error(valid_log):
    valid_log["service_name"] = "payment-service"

    result = ingest_logs([valid_log])

    error = result["rejected_logs"][0]

    assert error["error_type"] == "NORMALIZATION_ERROR"
    assert "Conflicting values" in error["message"]


def test_rejected_log_indexes(valid_log):
    result = ingest_logs([valid_log, {}, valid_log, None])

    indexes = [
        error["index"]
        for error in result["rejected_logs"]
    ]

    assert indexes == [1, 3]


def test_chronological_sorting():
    logs = execute_scenario("database_failure")
    logs.reverse()

    result = ingest_logs(logs)

    timestamps = [
        datetime.fromisoformat(log["timestamp"])
        for log in result["valid_logs"]
    ]

    assert timestamps == sorted(timestamps)


def test_timezone_normalization(valid_log):
    valid_log["timestamp"] = "2026-12-08T15:30:00+05:30"

    result = ingest_logs([valid_log])

    assert (
        result["valid_logs"][0]["timestamp"]
        == "2026-12-08T10:00:00+00:00"
    )


def test_missing_trace_id(valid_log):
    del valid_log["trace_id"]

    result = ingest_logs([valid_log])

    assert result["summary"]["accepted_logs"] == 1
    assert result["summary"]["uncorrelated_logs"] == 1
    assert result["summary"]["correlated_logs"] == 0


def test_correlated_log_count(valid_log):
    result = ingest_logs([valid_log, valid_log])

    assert result["summary"]["correlated_logs"] == 2
    assert result["summary"]["uncorrelated_logs"] == 0


def test_mixed_trace_availability(valid_log):
    uncorrelated_log = {
        **valid_log,
        "trace_id": None
    }

    result = ingest_logs([valid_log, uncorrelated_log])

    assert result["summary"]["correlated_logs"] == 1
    assert result["summary"]["uncorrelated_logs"] == 1


def test_full_acceptance_rate(valid_log):
    result = ingest_logs([valid_log])

    assert result["summary"]["acceptance_rate"] == 100.0


def test_partial_acceptance_rate(valid_log):
    result = ingest_logs([valid_log, valid_log, {}])

    assert result["summary"]["acceptance_rate"] == 66.67


def test_zero_acceptance_rate():
    result = ingest_logs([{}, None])

    assert result["summary"]["acceptance_rate"] == 0.0


@pytest.mark.parametrize(
    "invalid_batch",
    [None, "invalid", {}, 123, (), True]
)
def test_invalid_batch_type(invalid_batch):
    with pytest.raises(
        TypeError,
        match="Log batch must be a list"
    ):
        ingest_logs(invalid_batch)


def test_maximum_batch_size_exceeded():
    with pytest.raises(
        ValueError,
        match="Batch size cannot exceed"
    ):
        ingest_logs([{}] * (MAX_BATCH_SIZE + 1))


def test_maximum_batch_size_accepted(valid_log):
    result = ingest_logs([valid_log] * MAX_BATCH_SIZE)

    assert result["summary"]["accepted_logs"] == MAX_BATCH_SIZE
    assert result["summary"]["status"] == "SUCCESS"


def test_large_background_log_batch():
    logs = generate_background_noise(1000)

    result = ingest_logs(logs)

    assert result["summary"]["accepted_logs"] == 1000
    assert result["summary"]["rejected_logs"] == 0


def test_input_not_modified(valid_log):
    logs = [valid_log, {}]

    original = deepcopy(logs)

    ingest_logs(logs)

    assert logs == original


def test_unique_ingestion_ids():
    first = ingest_logs([])
    second = ingest_logs([])

    assert first["ingestion_id"] != second["ingestion_id"]


def test_ingestion_id_format():
    result = ingest_logs([])

    ingestion_id = result["ingestion_id"]

    assert len(ingestion_id) == 32
    assert UUID(ingestion_id).hex == ingestion_id


def test_ingestion_timestamp():
    result = ingest_logs([])

    timestamp = datetime.fromisoformat(
        result["ingested_at"]
    )

    assert timestamp.tzinfo is not None
    assert timestamp.utcoffset().total_seconds() == 0


def test_processing_time():
    result = ingest_logs([])

    assert result["processing_time_ms"] >= 0


def test_response_structure():
    result = ingest_logs([])

    assert set(result.keys()) == {
        "ingestion_id",
        "ingested_at",
        "processing_time_ms",
        "summary",
        "valid_logs",
        "rejected_logs"
    }


def test_summary_consistency(valid_log):
    result = ingest_logs([valid_log, {}, None])

    summary = result["summary"]

    assert summary["total_received"] == (
        summary["accepted_logs"] + summary["rejected_logs"]
    )

    assert summary["accepted_logs"] == (
        summary["correlated_logs"] + summary["uncorrelated_logs"]
    )

    assert summary["accepted_logs"] == len(result["valid_logs"])
    assert summary["rejected_logs"] == len(result["rejected_logs"])


def test_validation_error_excludes_raw_input(valid_log):
    valid_log["level"] = "INVALID_SECRET_VALUE"

    result = ingest_logs([valid_log])

    errors = result["rejected_logs"][0]["errors"]

    for error in errors:
        assert "input" not in error
        assert "ctx" not in error
        assert "url" not in error


def test_external_alias_compatibility():
    raw_log = {
        "time": "2026-12-08T10:00:00Z",
        "traceId": "trace-001",
        "service_name": "database-service",
        "severity": "fatal",
        "msg": "Database crashed"
    }

    result = ingest_logs([raw_log])

    assert result["summary"]["status"] == "SUCCESS"
    assert result["valid_logs"][0]["level"] == "ERROR"
    assert result["valid_logs"][0]["service"] == "database-service"


def test_duplicate_logs_retained(valid_log):
    result = ingest_logs([valid_log, valid_log])

    assert result["summary"]["accepted_logs"] == 2
    assert len(result["valid_logs"]) == 2
