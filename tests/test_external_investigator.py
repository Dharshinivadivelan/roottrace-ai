from copy import deepcopy

import pytest

from ingestion.external_investigator import investigate_external_logs
from ingestion.ingestion_engine import MAX_BATCH_SIZE
from simulator.scenario_registry import execute_scenario
from simulator.dataset_generator import generate_mixed_dataset


@pytest.fixture
def external_incident():
    events = [
        ("api-gateway", "info", "File upload request received"),
        ("upload-service", "info", "Uploading file to cloud storage"),
        ("storage-service", "fatal", "Storage connection failed"),
        (
            "upload-service",
            "error",
            "Upload failed because storage-service is unavailable"
        ),
        ("api-gateway", "error", "HTTP 503 Service Unavailable")
    ]

    return [
        {
            "time": f"2026-12-08T10:00:0{index}Z",
            "traceId": "upload-001",
            "service_name": service,
            "severity": level,
            "msg": message
        }
        for index, (service, level, message) in enumerate(events)
    ]


def test_external_incident_detection(external_incident):
    result = investigate_external_logs(external_incident)

    assert result["status"] == "SUCCESS"

    assert (
        result["investigation"]["summary"]["status"]
        == "FAILURE_DETECTED"
    )


def test_external_root_cause(external_incident):
    result = investigate_external_logs(external_incident)

    candidates = result["investigation"]["summary"][
        "root_cause_candidates"
    ]

    assert candidates[0]["service"] == "storage-service"
    assert candidates[0]["score"] == 125


def test_external_ingestion_summary(external_incident):
    result = investigate_external_logs(external_incident)

    summary = result["ingestion"]["summary"]

    assert summary["total_received"] == 5
    assert summary["accepted_logs"] == 5
    assert summary["rejected_logs"] == 0
    assert summary["acceptance_rate"] == 100.0


@pytest.mark.parametrize(
    "scenario, expected_status",
    [
        ("database_failure", "FAILURE_DETECTED"),
        ("payment_failure", "FAILURE_DETECTED"),
        ("api_timeout", "FAILURE_DETECTED"),
        ("authentication_failure", "WARNING_DETECTED"),
        ("successful_request", "HEALTHY")
    ]
)
def test_scenario_compatibility(scenario, expected_status):
    result = investigate_external_logs(
        execute_scenario(scenario)
    )

    assert result["status"] == "SUCCESS"

    assert (
        result["investigation"]["summary"]["status"]
        == expected_status
    )


@pytest.mark.parametrize(
    "scenario, expected_service",
    [
        ("database_failure", "database-service"),
        ("payment_failure", "payment-service"),
        ("api_timeout", "inventory-service")
    ]
)
def test_root_cause_compatibility(scenario, expected_service):
    result = investigate_external_logs(
        execute_scenario(scenario)
    )

    candidates = result["investigation"]["summary"][
        "root_cause_candidates"
    ]

    assert candidates[0]["service"] == expected_service


def test_partial_success(external_incident):
    logs = external_incident + [{}, "invalid log"]

    result = investigate_external_logs(logs)

    assert result["status"] == "PARTIAL_SUCCESS"
    assert result["ingestion"]["summary"]["accepted_logs"] == 5
    assert result["ingestion"]["summary"]["rejected_logs"] == 2

    assert (
        result["investigation"]["summary"]["status"]
        == "FAILURE_DETECTED"
    )


def test_partial_success_root_cause(external_incident):
    result = investigate_external_logs(
        external_incident + [None, {}]
    )

    candidates = result["investigation"]["summary"][
        "root_cause_candidates"
    ]

    assert candidates[0]["service"] == "storage-service"


def test_all_invalid_logs():
    result = investigate_external_logs([{}, None, "invalid"])

    assert result["status"] == "INGESTION_FAILED"
    assert result["investigation"] is None
    assert result["ingestion"]["summary"]["rejected_logs"] == 3


def test_empty_batch():
    result = investigate_external_logs([])

    assert result["status"] == "NO_DATA"
    assert result["investigation"] is None

    assert (
        result["ingestion"]["summary"]["status"]
        == "EMPTY_BATCH"
    )


def test_healthy_logs():
    result = investigate_external_logs(
        execute_scenario("successful_request")
    )

    summary = result["investigation"]["summary"]

    assert summary["status"] == "HEALTHY"
    assert summary["root_cause_candidates"] == []


def test_missing_trace_ids(external_incident):
    for log in external_incident:
        del log["traceId"]

    result = investigate_external_logs(external_incident)

    summary = result["investigation"]["summary"]

    assert result["status"] == "SUCCESS"
    assert summary["status"] == "INSUFFICIENT_DATA"
    assert summary["uncorrelated_logs"] == 5
    assert summary["root_cause_candidates"] == []


def test_multiple_independent_incidents():
    logs = (
        execute_scenario("database_failure")
        + execute_scenario("payment_failure")
        + execute_scenario("api_timeout")
    )

    result = investigate_external_logs(logs)

    summary = result["investigation"]["summary"]

    assert summary["total_logs"] == 17
    assert summary["failed_traces"] == 3

    services = {
        candidate["service"]
        for candidate in summary["root_cause_candidates"]
    }

    assert services == {
        "database-service",
        "payment-service",
        "inventory-service"
    }


def test_large_mixed_dataset():
    logs = generate_mixed_dataset(
        "database_failure",
        noise_count=1000
    )

    result = investigate_external_logs(logs)

    assert result["status"] == "SUCCESS"
    assert result["ingestion"]["summary"]["accepted_logs"] == 1005

    candidates = result["investigation"]["summary"][
        "root_cause_candidates"
    ]

    assert candidates[0]["service"] == "database-service"


def test_rejected_log_details(external_incident):
    result = investigate_external_logs(
        external_incident + [{}]
    )

    rejected = result["ingestion"]["rejected_logs"]

    assert len(rejected) == 1
    assert rejected[0]["index"] == 5
    assert rejected[0]["error_type"] == "SCHEMA_VALIDATION_ERROR"


def test_response_structure():
    result = investigate_external_logs([])

    assert set(result.keys()) == {
        "source",
        "status",
        "total_processing_time_ms",
        "ingestion",
        "investigation"
    }


def test_source_identifier():
    result = investigate_external_logs([])

    assert result["source"] == "external_logs"


def test_total_processing_time(external_incident):
    result = investigate_external_logs(external_incident)

    assert result["total_processing_time_ms"] >= 0


def test_unique_ingestion_ids(external_incident):
    first = investigate_external_logs(external_incident)
    second = investigate_external_logs(external_incident)

    assert (
        first["ingestion"]["ingestion_id"]
        != second["ingestion"]["ingestion_id"]
    )


def test_unique_investigation_ids(external_incident):
    first = investigate_external_logs(external_incident)
    second = investigate_external_logs(external_incident)

    assert (
        first["investigation"]["investigation_id"]
        != second["investigation"]["investigation_id"]
    )


def test_input_not_modified(external_incident):
    original = deepcopy(external_incident)

    investigate_external_logs(external_incident)

    assert external_incident == original


def test_reverse_log_order(external_incident):
    external_incident.reverse()

    result = investigate_external_logs(external_incident)

    candidates = result["investigation"]["summary"][
        "root_cause_candidates"
    ]

    assert candidates[0]["service"] == "storage-service"


def test_summary_consistency(external_incident):
    result = investigate_external_logs(
        external_incident + [{}, None]
    )

    ingestion_summary = result["ingestion"]["summary"]
    investigation_summary = result["investigation"]["summary"]

    assert (
        ingestion_summary["accepted_logs"]
        == investigation_summary["total_logs"]
    )


@pytest.mark.parametrize(
    "invalid_batch",
    [None, {}, "invalid batch"]
)
def test_invalid_batch_type(invalid_batch):
    with pytest.raises(TypeError):
        investigate_external_logs(invalid_batch)


def test_batch_size_limit():
    with pytest.raises(
        ValueError,
        match="Batch size cannot exceed"
    ):
        investigate_external_logs(
            [{}] * (MAX_BATCH_SIZE + 1)
        )


def test_no_redundant_valid_logs(external_incident):
    result = investigate_external_logs(external_incident)

    assert "valid_logs" not in result["ingestion"]


def test_pipeline_and_incident_status_independence(external_incident):
    result = investigate_external_logs(external_incident)

    assert result["status"] == "SUCCESS"

    assert (
        result["investigation"]["summary"]["status"]
        == "FAILURE_DETECTED"
    )
