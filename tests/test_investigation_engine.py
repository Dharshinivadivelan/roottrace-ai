import pytest

from datetime import datetime
from uuid import UUID

from investigation.investigation_engine import investigate_incident
from simulator.scenario_registry import execute_scenario
from simulator.dataset_generator import generate_mixed_dataset


def test_empty_dataset():

    result = investigate_incident([])

    summary = result["summary"]

    assert summary["status"] == "NO_DATA"
    assert summary["total_logs"] == 0
    assert summary["total_traces"] == 0
    assert summary["failed_traces"] == 0
    assert summary["root_cause_candidates"] == []


@pytest.mark.parametrize(
    "scenario_name, expected_status",
    [
        ("database_failure", "FAILURE_DETECTED"),
        ("payment_failure", "FAILURE_DETECTED"),
        ("api_timeout", "FAILURE_DETECTED"),
        ("authentication_failure", "WARNING_DETECTED"),
        ("successful_request", "HEALTHY")
    ]
)
def test_investigation_status(scenario_name, expected_status):

    logs = execute_scenario(scenario_name)

    result = investigate_incident(logs)

    assert result["summary"]["status"] == expected_status


@pytest.mark.parametrize(
    "scenario_name, expected_service, expected_score",
    [
        ("database_failure", "database-service", 105),
        ("payment_failure", "payment-service", 105),
        ("api_timeout", "inventory-service", 90)
    ]
)
def test_root_cause_candidates(
    scenario_name, expected_service, expected_score
):

    logs = execute_scenario(scenario_name)

    result = investigate_incident(logs)

    candidate = result["summary"]["root_cause_candidates"][0]

    assert candidate["service"] == expected_service
    assert candidate["score"] == expected_score


def test_investigation_id():

    result = investigate_incident([])

    investigation_id = UUID(result["investigation_id"])

    assert investigation_id.version == 4


def test_unique_investigation_ids():

    first = investigate_incident([])

    second = investigate_incident([])

    assert first["investigation_id"] != second["investigation_id"]


def test_investigation_timestamp():

    result = investigate_incident([])

    timestamp = datetime.fromisoformat(
        result["investigated_at"]
    )

    assert timestamp.tzinfo is not None
    assert timestamp.utcoffset().total_seconds() == 0


def test_engine_version():

    result = investigate_incident([])

    assert result["engine_version"] == "0.1.0"


def test_processing_time():

    result = investigate_incident(
        execute_scenario("database_failure")
    )

    assert result["processing_time_ms"] >= 0


def test_complete_response_structure():

    result = investigate_incident(
        execute_scenario("database_failure")
    )

    expected_keys = {
        "investigation_id",
        "investigated_at",
        "engine_version",
        "processing_time_ms",
        "summary",
        "trace_analysis",
        "service_graph",
        "failure_propagation",
        "root_cause_ranking",
        "anomaly_detection",
    }

    assert set(result.keys()) == expected_keys

    assert isinstance(result["anomaly_detection"], dict)

    assert "combined_status" in result["summary"]

def test_mixed_dataset():

    logs = generate_mixed_dataset(
        "database_failure",
        noise_count=20
    )

    result = investigate_incident(logs)

    summary = result["summary"]

    assert summary["total_logs"] == 25
    assert summary["total_traces"] == 21
    assert summary["failed_traces"] == 1
    assert summary["uncorrelated_logs"] == 0


def test_large_dataset():

    logs = generate_mixed_dataset(
        "api_timeout",
        noise_count=1000
    )

    result = investigate_incident(logs)

    summary = result["summary"]

    assert summary["total_logs"] == 1005
    assert summary["total_traces"] == 1001
    assert summary["failed_traces"] == 1

    assert (
        summary["root_cause_candidates"][0]["service"]
        == "inventory-service"
    )


def test_multiple_independent_failures():

    logs = (
        execute_scenario("database_failure")
        + execute_scenario("payment_failure")
        + execute_scenario("api_timeout")
    )

    result = investigate_incident(logs)

    summary = result["summary"]

    assert summary["total_logs"] == 17
    assert summary["total_traces"] == 3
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


def test_trace_classification_consistency():

    logs = generate_mixed_dataset(
        "database_failure",
        noise_count=100
    )

    result = investigate_incident(logs)

    summary = result["summary"]

    classified_traces = (
        summary["failed_traces"]
        + summary["warning_traces"]
        + summary["healthy_traces"]
    )

    assert classified_traces == summary["total_traces"]


def test_module_consistency():

    result = investigate_incident(
        execute_scenario("database_failure")
    )

    summary = result["summary"]

    assert summary["failed_traces"] == (
        result["trace_analysis"]["failed_trace_count"]
    )

    assert summary["failed_traces"] == (
        result["failure_propagation"]["failed_trace_count"]
    )

    assert summary["failed_traces"] == (
        result["root_cause_ranking"]["investigated_trace_count"]
    )


def test_graph_summary_consistency():

    result = investigate_incident(
        execute_scenario("payment_failure")
    )

    summary = result["summary"]

    graph = result["service_graph"]

    assert summary["total_services"] == graph["total_nodes"]

    assert (
        summary["total_service_connections"]
        == graph["total_edges"]
    )


def test_candidate_score_consistency():

    result = investigate_incident(
        execute_scenario("api_timeout")
    )

    candidate = result["summary"]["root_cause_candidates"][0]

    assert candidate["score"] == (
        candidate["base_score"]
        + candidate["graph_score"]
    )


def test_candidate_sorting():

    logs = (
        execute_scenario("api_timeout")
        + execute_scenario("database_failure")
        + execute_scenario("payment_failure")
    )

    result = investigate_incident(logs)

    candidates = result["summary"]["root_cause_candidates"]

    assert [
        candidate["service"]
        for candidate in candidates
    ] == [
        "database-service",
        "payment-service",
        "inventory-service"
    ]


def test_insufficient_data():

    logs = [
        {
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed",
            "timestamp": "2026-01-01T10:00:00+00:00"
        }
    ]

    result = investigate_incident(logs)

    summary = result["summary"]

    assert summary["status"] == "INSUFFICIENT_DATA"
    assert summary["total_traces"] == 0
    assert summary["uncorrelated_logs"] == 1


def test_incomplete_data():

    logs = execute_scenario("successful_request")

    logs.append({
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed",
        "timestamp": "2026-01-01T10:00:00+00:00"
    })

    result = investigate_incident(logs)

    summary = result["summary"]

    assert summary["status"] == "INCOMPLETE_DATA"
    assert summary["uncorrelated_logs"] == 1


def test_failure_with_uncorrelated_logs():

    logs = execute_scenario("database_failure")

    logs.append({
        "service": "worker-service",
        "level": "ERROR",
        "message": "Background operation failed",
        "timestamp": "2026-01-01T10:00:00+00:00"
    })

    result = investigate_incident(logs)

    summary = result["summary"]

    assert summary["status"] == "FAILURE_DETECTED"
    assert summary["failed_traces"] == 1
    assert summary["uncorrelated_logs"] == 1


def test_input_logs_not_modified():

    logs = execute_scenario("api_timeout")

    original_logs = [log.copy() for log in logs]

    investigate_incident(logs)

    assert logs == original_logs