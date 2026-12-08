import pytest
from datetime import datetime
from collections import Counter

from simulator.dataset_generator import generate_mixed_dataset


@pytest.mark.parametrize(
    "scenario_name, incident_count",
    [
        ("database_failure", 5),
        ("payment_failure", 7),
        ("api_timeout", 5),
        ("authentication_failure", 5),
        ("successful_request", 6)
    ]
)
def test_mixed_dataset_count(scenario_name, incident_count):

    logs = generate_mixed_dataset(scenario_name, 20)

    assert len(logs) == incident_count + 20


def test_mixed_dataset_chronological_order():

    logs = generate_mixed_dataset("database_failure", 50)

    timestamps = [
        datetime.fromisoformat(log["timestamp"])
        for log in logs
    ]

    assert timestamps == sorted(timestamps)


def test_mixed_dataset_trace_distribution():

    logs = generate_mixed_dataset("database_failure", 20)

    trace_counts = Counter(
        log["trace_id"] for log in logs
    )

    assert len(trace_counts) == 21
    assert max(trace_counts.values()) == 5
    assert sum(
        count == 1 for count in trace_counts.values()
    ) == 20


def test_mixed_dataset_error_preservation():

    logs = generate_mixed_dataset("database_failure", 50)

    error_logs = [
        log for log in logs
        if log["level"] == "ERROR"
    ]

    assert len(error_logs) == 3

    assert any(
        log["service"] == "database-service"
        and log["message"] == "Database connection failed"
        for log in error_logs
    )


def test_dataset_without_noise():

    logs = generate_mixed_dataset("database_failure", 0)

    assert len(logs) == 5
    assert len({log["trace_id"] for log in logs}) == 1


def test_dataset_invalid_scenario():

    with pytest.raises(ValueError, match="Invalid scenario"):
        generate_mixed_dataset("network_failure", 20)


def test_dataset_negative_noise():

    with pytest.raises(
        ValueError,
        match="Log count cannot be negative"
    ):
        generate_mixed_dataset("database_failure", -5)