import pytest

from investigation.trace_analyzer import analyze_traces
from simulator.dataset_generator import generate_mixed_dataset


def test_empty_dataset():

    result = analyze_traces([])

    assert result["total_input_logs"] == 0
    assert result["total_traces"] == 0
    assert result["failed_trace_count"] == 0
    assert result["warning_trace_count"] == 0
    assert result["healthy_trace_count"] == 0


def test_total_input_logs():

    logs = generate_mixed_dataset("database_failure", 20)

    result = analyze_traces(logs)

    assert result["total_input_logs"] == 25


def test_total_trace_count():

    logs = generate_mixed_dataset("database_failure", 20)

    result = analyze_traces(logs)

    assert result["total_traces"] == 21


def test_correlated_log_count():

    logs = generate_mixed_dataset("database_failure", 20)

    result = analyze_traces(logs)

    assert result["correlated_logs"] == 25
    assert result["uncorrelated_logs"] == 0


@pytest.mark.parametrize(
    "scenario_name, expected_failed_count",
    [
        ("database_failure", 1),
        ("payment_failure", 1),
        ("api_timeout", 1),
        ("authentication_failure", 0),
        ("successful_request", 0)
    ]
)
def test_failed_trace_detection(
    scenario_name, expected_failed_count
):

    logs = generate_mixed_dataset(scenario_name, 20)

    result = analyze_traces(logs)

    assert result["failed_trace_count"] == expected_failed_count


def test_classification_consistency():

    logs = generate_mixed_dataset("database_failure", 20)

    result = analyze_traces(logs)

    classified_count = (
        result["failed_trace_count"]
        + result["warning_trace_count"]
        + result["healthy_trace_count"]
    )

    assert classified_count == result["total_traces"]


def test_failed_trace_details():

    logs = generate_mixed_dataset("database_failure", 20)

    result = analyze_traces(logs)

    failed_trace = result["failed_traces"][0]

    assert failed_trace["status"] == "FAILED"
    assert failed_trace["error_count"] == 3
    assert failed_trace["total_logs"] == 5
    assert "database-service" in failed_trace["services"]


def test_uncorrelated_logs():

    logs = generate_mixed_dataset("database_failure", 20)

    logs.append({
        "timestamp": "2026-01-01T10:00:00+00:00",
        "service": "monitoring-service",
        "level": "INFO",
        "message": "Log without trace ID"
    })

    result = analyze_traces(logs)

    assert result["total_input_logs"] == 26
    assert result["correlated_logs"] == 25
    assert result["uncorrelated_logs"] == 1


def test_zero_background_noise():

    logs = generate_mixed_dataset("database_failure", 0)

    result = analyze_traces(logs)

    assert result["total_traces"] == 1
    assert result["failed_trace_count"] == 1
    assert result["warning_trace_count"] == 0
    assert result["healthy_trace_count"] == 0


def test_large_dataset():

    logs = generate_mixed_dataset("database_failure", 1000)

    result = analyze_traces(logs)

    assert result["total_input_logs"] == 1005
    assert result["total_traces"] == 1001
    assert result["correlated_logs"] == 1005
    assert result["failed_trace_count"] == 1
