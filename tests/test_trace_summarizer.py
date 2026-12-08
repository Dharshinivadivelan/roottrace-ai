import pytest

from investigation.trace_summarizer import summarize_trace
from simulator.scenario_registry import execute_scenario


def test_empty_trace():

    with pytest.raises(ValueError):
        summarize_trace("test_trace", [])


def test_trace_id():

    logs = execute_scenario("database_failure")

    summary = summarize_trace(logs[0]["trace_id"], logs)

    assert summary["trace_id"] == logs[0]["trace_id"]


def test_total_log_count():

    logs = execute_scenario("database_failure")

    summary = summarize_trace(logs[0]["trace_id"], logs)

    assert summary["total_logs"] == 5


def test_unique_services():

    logs = execute_scenario("database_failure")

    summary = summarize_trace(logs[0]["trace_id"], logs)

    assert summary["service_count"] == 3

    assert summary["services"] == [
        "api-gateway",
        "order-service",
        "database-service"
    ]


def test_severity_counts():

    logs = execute_scenario("database_failure")

    summary = summarize_trace(logs[0]["trace_id"], logs)

    assert summary["info_count"] == 2
    assert summary["warning_count"] == 0
    assert summary["error_count"] == 3


def test_duration_calculation():

    logs = [
        {
            "timestamp": "2026-01-01T10:00:00+00:00",
            "service": "api-gateway",
            "level": "INFO"
        },
        {
            "timestamp": "2026-01-01T10:00:03.500000+00:00",
            "service": "database-service",
            "level": "ERROR"
        }
    ]

    summary = summarize_trace("test_trace", logs)

    assert summary["duration_ms"] == 3500.0


def test_single_log_duration():

    logs = execute_scenario("successful_request")[:1]

    summary = summarize_trace(logs[0]["trace_id"], logs)

    assert summary["duration_ms"] == 0


@pytest.mark.parametrize(
    "scenario_name, expected_status",
    [
        ("database_failure", "FAILED"),
        ("payment_failure", "FAILED"),
        ("api_timeout", "FAILED"),
        ("authentication_failure", "WARNING"),
        ("successful_request", "HEALTHY")
    ]
)
def test_trace_status(scenario_name, expected_status):

    logs = execute_scenario(scenario_name)

    summary = summarize_trace(logs[0]["trace_id"], logs)

    assert summary["status"] == expected_status
