import pytest

from investigation.failure_propagation import analyze_failure_propagation
from simulator.scenario_registry import execute_scenario
from simulator.dataset_generator import generate_mixed_dataset


def test_empty_dataset():

    result = analyze_failure_propagation([])

    assert result == {
        "total_traces": 0,
        "failed_trace_count": 0,
        "failed_traces": []
    }


@pytest.mark.parametrize(
    "scenario_name, expected_origin, expected_errors",
    [
        ("database_failure", "database-service", 3),
        ("payment_failure", "payment-service", 3),
        ("api_timeout", "product-service", 2)
    ]
)
def test_failure_origin(
    scenario_name, expected_origin, expected_errors
):

    logs = execute_scenario(scenario_name)

    result = analyze_failure_propagation(logs)

    assert result["failed_trace_count"] == 1

    failure = result["failed_traces"][0]

    assert failure["origin_candidate"] == expected_origin
    assert failure["total_errors"] == expected_errors


@pytest.mark.parametrize(
    "scenario_name",
    [
        "authentication_failure",
        "successful_request"
    ]
)
def test_non_failed_scenarios(scenario_name):

    logs = execute_scenario(scenario_name)

    result = analyze_failure_propagation(logs)

    assert result["total_traces"] == 1
    assert result["failed_trace_count"] == 0
    assert result["failed_traces"] == []


def test_affected_services():

    logs = execute_scenario("database_failure")

    result = analyze_failure_propagation(logs)

    failure = result["failed_traces"][0]

    assert failure["affected_services"] == [
        "database-service",
        "order-service",
        "api-gateway"
    ]

    assert failure["affected_service_count"] == 3


def test_first_error_evidence():

    logs = execute_scenario("database_failure")

    result = analyze_failure_propagation(logs)

    first_error = result["failed_traces"][0]["first_error"]

    assert first_error["level"] == "ERROR"
    assert first_error["service"] == "database-service"
    assert first_error["message"] == "Database connection failed"


def test_error_sequence():

    logs = execute_scenario("database_failure")

    result = analyze_failure_propagation(logs)

    sequence = result["failed_traces"][0]["error_sequence"]

    assert len(sequence) == 3

    assert [event["service"] for event in sequence] == [
        "database-service",
        "order-service",
        "api-gateway"
    ]


def test_propagation_delays():

    logs = execute_scenario("database_failure")

    result = analyze_failure_propagation(logs)

    sequence = result["failed_traces"][0]["error_sequence"]

    delays = [
        event["delay_from_first_error_ms"]
        for event in sequence
    ]

    assert delays[0] == 0
    assert delays[0] < delays[1] < delays[2]


def test_exact_propagation_duration():

    logs = [
        {
            "trace_id": "trace-1",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database failed",
            "timestamp": "2026-01-01T10:00:00.000+00:00"
        },
        {
            "trace_id": "trace-1",
            "service": "order-service",
            "level": "ERROR",
            "message": "Order failed",
            "timestamp": "2026-01-01T10:00:00.150+00:00"
        },
        {
            "trace_id": "trace-1",
            "service": "api-gateway",
            "level": "ERROR",
            "message": "Request failed",
            "timestamp": "2026-01-01T10:00:00.300+00:00"
        }
    ]

    result = analyze_failure_propagation(logs)

    failure = result["failed_traces"][0]

    assert failure["propagation_duration_ms"] == 300.0

    assert [
        event["delay_from_first_error_ms"]
        for event in failure["error_sequence"]
    ] == [0.0, 150.0, 300.0]


def test_single_error():

    logs = [
        {
            "trace_id": "trace-1",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database failed",
            "timestamp": "2026-01-01T10:00:00+00:00"
        }
    ]

    result = analyze_failure_propagation(logs)

    failure = result["failed_traces"][0]

    assert failure["total_errors"] == 1
    assert failure["affected_service_count"] == 1
    assert failure["propagation_duration_ms"] == 0


def test_background_noise_isolation():

    logs = generate_mixed_dataset("database_failure", 1000)

    result = analyze_failure_propagation(logs)

    assert result["total_traces"] == 1001
    assert result["failed_trace_count"] == 1

    failure = result["failed_traces"][0]

    assert failure["origin_candidate"] == "database-service"
    assert failure["total_errors"] == 3


def test_multiple_independent_failures():

    logs = (
        execute_scenario("database_failure")
        + execute_scenario("payment_failure")
    )

    result = analyze_failure_propagation(logs)

    assert result["total_traces"] == 2
    assert result["failed_trace_count"] == 2

    origins = {
        failure["origin_candidate"]
        for failure in result["failed_traces"]
    }

    assert origins == {
        "database-service",
        "payment-service"
    }


def test_unordered_logs():

    logs = execute_scenario("database_failure")

    original_result = analyze_failure_propagation(logs)

    logs.reverse()

    reordered_result = analyze_failure_propagation(logs)

    assert original_result == reordered_result


def test_missing_trace_id():

    logs = [
        {
            "service": "database-service",
            "level": "ERROR",
            "message": "Database failed",
            "timestamp": "2026-01-01T10:00:00+00:00"
        }
    ]

    result = analyze_failure_propagation(logs)

    assert result["total_traces"] == 0
    assert result["failed_trace_count"] == 0


def test_duplicate_affected_services():

    logs = execute_scenario("database_failure")

    database_error = next(
        log for log in logs
        if log["service"] == "database-service"
        and log["level"] == "ERROR"
    )

    logs.append(database_error.copy())

    result = analyze_failure_propagation(logs)

    failure = result["failed_traces"][0]

    assert failure["total_errors"] == 4
    assert failure["affected_service_count"] == 3