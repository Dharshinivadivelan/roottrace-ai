import pytest

from investigation.service_graph import build_service_graph
from simulator.scenario_registry import execute_scenario
from simulator.dataset_generator import generate_mixed_dataset


def test_empty_graph():

    graph = build_service_graph([])

    assert graph == {
        "total_nodes": 0,
        "total_edges": 0,
        "nodes": [],
        "edges": []
    }


def test_database_graph_nodes():

    logs = execute_scenario("database_failure")

    graph = build_service_graph(logs)

    assert graph["total_nodes"] == 3

    assert set(graph["nodes"]) == {
        "api-gateway",
        "order-service",
        "database-service"
    }


def test_database_graph_edges():

    logs = execute_scenario("database_failure")

    graph = build_service_graph(logs)

    actual_edges = {
        (edge["source"], edge["target"])
        for edge in graph["edges"]
    }

    expected_edges = {
        ("api-gateway", "order-service"),
        ("order-service", "database-service"),
        ("database-service", "order-service"),
        ("order-service", "api-gateway")
    }

    assert actual_edges == expected_edges
    assert graph["total_edges"] == 4


@pytest.mark.parametrize(
    "scenario_name, expected_nodes, expected_edges",
    [
        ("database_failure", 3, 4),
        ("payment_failure", 4, 5),
        ("api_timeout", 3, 4),
        ("authentication_failure", 2, 2),
        ("successful_request", 4, 5)
    ]
)
def test_scenario_graph(
    scenario_name, expected_nodes, expected_edges
):

    logs = execute_scenario(scenario_name)

    graph = build_service_graph(logs)

    assert graph["total_nodes"] == expected_nodes
    assert graph["total_edges"] == expected_edges


def test_no_self_loops():

    logs = execute_scenario("authentication_failure")

    graph = build_service_graph(logs)

    assert all(
        edge["source"] != edge["target"]
        for edge in graph["edges"]
    )


def test_edge_weights():

    logs = (
        execute_scenario("database_failure")
        + execute_scenario("database_failure")
    )

    graph = build_service_graph(logs)

    assert graph["total_edges"] == 4

    assert all(
        edge["weight"] == 2
        for edge in graph["edges"]
    )


def test_background_noise_isolation():

    logs = generate_mixed_dataset(
        "database_failure", 100
    )

    graph = build_service_graph(logs)

    assert graph["total_edges"] == 4

    assert all(
        edge["weight"] == 1
        for edge in graph["edges"]
    )


def test_single_service_graph():

    logs = [
        {
            "trace_id": "trace-1",
            "timestamp": "2026-01-01T10:00:00+00:00",
            "service": "cache-service"
        }
    ]

    graph = build_service_graph(logs)

    assert graph["total_nodes"] == 1
    assert graph["total_edges"] == 0
    assert graph["nodes"] == ["cache-service"]


def test_missing_trace_id():

    logs = [
        {
            "timestamp": "2026-01-01T10:00:00+00:00",
            "service": "cache-service"
        }
    ]

    graph = build_service_graph(logs)

    assert graph["total_nodes"] == 0
    assert graph["total_edges"] == 0


def test_unordered_logs():

    logs = execute_scenario("database_failure")

    original_graph = build_service_graph(logs)

    logs.reverse()

    reordered_graph = build_service_graph(logs)

    assert original_graph == reordered_graph