import pytest

from simulator.scenario_registry import execute_scenario
from datetime import datetime

from simulator.scenario_registry import SCENARIO_REGISTRY


@pytest.mark.parametrize(
    "scenario_name, expected_count",
    [
        ("database_failure", 5),
        ("payment_failure", 7),
        ("api_timeout", 5),
        ("authentication_failure", 5),
        ("successful_request", 6)
    ]
)
def test_scenario_log_count(scenario_name, expected_count):

    logs = execute_scenario(scenario_name)

    assert len(logs) == expected_count

@pytest.mark.parametrize(
    "scenario_name",
    list(SCENARIO_REGISTRY.keys())
)
def test_trace_consistency(scenario_name):

    logs = execute_scenario(scenario_name)

    trace_ids = {
        log["trace_id"] for log in logs
    }

    assert len(trace_ids) == 1
    assert all(log["trace_id"] for log in logs)

@pytest.mark.parametrize(
    "scenario_name",
    list(SCENARIO_REGISTRY.keys())
)
def test_scenario_timeline(scenario_name):

    logs = execute_scenario(scenario_name)

    timestamps = [
        datetime.fromisoformat(log["timestamp"])
        for log in logs
    ]

    assert all(
        earlier < later
        for earlier, later in zip(
            timestamps, timestamps[1:]
        )
    )

@pytest.mark.parametrize(
    "scenario_name",
    list(SCENARIO_REGISTRY.keys())
)
def test_scenario_log_structure(scenario_name):

    logs = execute_scenario(scenario_name)

    required_fields = {
        "timestamp",
        "trace_id",
        "service",
        "level",
        "message"
    }

    for log in logs:

        assert required_fields.issubset(log.keys())

        assert log["level"] in {
            "INFO", "WARNING", "ERROR"
        }

@pytest.mark.parametrize(
    "scenario_name, failed_service",
    [
        ("database_failure", "database-service"),
        ("payment_failure", "payment-service"),
        ("api_timeout", "product-service")
    ]
)
def test_failure_behaviour(scenario_name, failed_service):

    logs = execute_scenario(scenario_name)

    assert any(
        log["service"] == failed_service
        and log["level"] == "ERROR"
        for log in logs
    )

    assert logs[-1]["service"] == "api-gateway"
    assert logs[-1]["level"] == "ERROR"

def test_successful_request_behaviour():

    logs = execute_scenario("successful_request")

    assert all(
        log["level"] == "INFO"
        for log in logs
    )

    assert logs[-1]["message"] == "HTTP 200 OK"


def test_authentication_failure_behaviour():

    logs = execute_scenario("authentication_failure")

    assert any(
        log["level"] == "WARNING"
        for log in logs
    )

    assert not any(
        log["level"] == "ERROR"
        for log in logs
    )

    assert logs[-1]["message"] == "HTTP 401 Unauthorized"


def test_invalid_scenario():

    with pytest.raises(
        ValueError,
        match="Invalid scenario"
    ):
        execute_scenario("network_failure")