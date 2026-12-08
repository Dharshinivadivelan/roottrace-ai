from datetime import datetime
from random import shuffle

from investigation.trace_correlator import correlate_traces
from simulator.dataset_generator import generate_mixed_dataset
from simulator.scenario_registry import execute_scenario


def test_empty_logs():

    assert correlate_traces([]) == {}


def test_single_trace():

    logs = execute_scenario("database_failure")

    traces = correlate_traces(logs)

    assert len(traces) == 1
    assert len(next(iter(traces.values()))) == 5


def test_multiple_traces():

    logs = generate_mixed_dataset("database_failure", 20)

    traces = correlate_traces(logs)

    assert len(traces) == 21


def test_log_preservation():

    logs = generate_mixed_dataset("database_failure", 20)

    traces = correlate_traces(logs)

    total_correlated_logs = sum(
        len(group) for group in traces.values()
    )

    assert total_correlated_logs == len(logs)


def test_trace_id_consistency():

    logs = generate_mixed_dataset("payment_failure", 20)

    traces = correlate_traces(logs)

    for trace_id, trace_logs in traces.items():

        assert all(
            log["trace_id"] == trace_id
            for log in trace_logs
        )


def test_chronological_order():

    logs = execute_scenario("database_failure")

    shuffle(logs)

    traces = correlate_traces(logs)

    for trace_logs in traces.values():

        timestamps = [
            datetime.fromisoformat(log["timestamp"])
            for log in trace_logs
        ]

        assert timestamps == sorted(timestamps)


def test_missing_trace_id():

    logs = [
        {
            "timestamp": "2026-01-01T10:00:00+00:00",
            "service": "api-gateway",
            "level": "INFO",
            "message": "Log without trace ID"
        }
    ]

    assert correlate_traces(logs) == {}


def test_null_trace_id():

    logs = [{"trace_id": None}]

    assert correlate_traces(logs) == {}


def test_empty_trace_id():

    logs = [{"trace_id": ""}]

    assert correlate_traces(logs) == {}


def test_input_logs_not_modified():

    logs = execute_scenario("database_failure")

    logs.reverse()

    original_logs = [log.copy() for log in logs]

    correlate_traces(logs)

    assert logs == original_logs
