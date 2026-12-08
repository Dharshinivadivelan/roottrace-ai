import pytest

from investigation.graph_evidence import (
    build_adjacency_list,
    find_reachable_services,
    extract_graph_evidence
)

from investigation.service_graph import build_service_graph
from simulator.scenario_registry import execute_scenario


def test_adjacency_list():

    logs = execute_scenario("database_failure")

    graph = build_service_graph(logs)

    adjacency = build_adjacency_list(graph)

    assert adjacency == {
        "api-gateway": {"order-service"},
        "order-service": {
            "database-service",
            "api-gateway"
        },
        "database-service": {"order-service"}
    }


def test_empty_adjacency_list():

    graph = build_service_graph([])

    assert build_adjacency_list(graph) == {}


def test_linear_bfs():

    adjacency = {
        "A": {"B"},
        "B": {"C"},
        "C": {"D"},
        "D": set()
    }

    assert find_reachable_services(
        adjacency, "A"
    ) == ["B", "C", "D"]


def test_cyclic_bfs():

    adjacency = {
        "A": {"B"},
        "B": {"C"},
        "C": {"A"}
    }

    assert find_reachable_services(
        adjacency, "A"
    ) == ["B", "C"]


def test_branching_graph():

    adjacency = {
        "A": {"B", "C"},
        "B": {"D"},
        "C": {"E"},
        "D": set(),
        "E": set()
    }

    assert find_reachable_services(
        adjacency, "A"
    ) == ["B", "C", "D", "E"]


def test_disconnected_graph():

    adjacency = {
        "A": {"B"},
        "B": set(),
        "C": {"D"},
        "D": set()
    }

    assert find_reachable_services(
        adjacency, "A"
    ) == ["B"]


def test_isolated_node():

    adjacency = {
        "A": set()
    }

    assert find_reachable_services(
        adjacency, "A"
    ) == []


def test_unknown_source():

    adjacency = {
        "A": {"B"},
        "B": set()
    }

    assert find_reachable_services(
        adjacency, "X"
    ) == []


def test_empty_dataset():

    assert extract_graph_evidence([]) == {}


def test_database_service_degrees():

    evidence = extract_graph_evidence(
        execute_scenario("database_failure")
    )

    database = evidence["database-service"]

    assert database["in_degree"] == 1
    assert database["out_degree"] == 1


def test_order_service_degrees():

    evidence = extract_graph_evidence(
        execute_scenario("database_failure")
    )

    order = evidence["order-service"]

    assert order["in_degree"] == 2
    assert order["out_degree"] == 2


def test_database_reachable_error_services():

    evidence = extract_graph_evidence(
        execute_scenario("database_failure")
    )

    database = evidence["database-service"]

    assert database["reachable_error_services"] == [
        "api-gateway",
        "order-service"
    ]

    assert database["reachable_error_count"] == 2


@pytest.mark.parametrize(
    "scenario_name, expected_scores",
    [
        (
            "database_failure",
            {
                "database-service": 10,
                "order-service": 5,
                "api-gateway": 0
            }
        ),
        (
            "payment_failure",
            {
                "payment-service": 10,
                "order-service": 5,
                "api-gateway": 0
            }
        ),
        (
            "api_timeout",
            {
                "inventory-service": 10,
                "product-service": 5,
                "api-gateway": 0
            }
        ),
        (
            "authentication_failure",
            {
                "auth-service": 0,
                "api-gateway": 0
            }
        ),
        (
            "successful_request",
            {}
        )
    ]
)
def test_scenario_graph_scores(
    scenario_name, expected_scores
):

    evidence = extract_graph_evidence(
        execute_scenario(scenario_name)
    )

    actual_scores = {
        service: details["graph_score"]
        for service, details in evidence.items()
    }

    assert actual_scores == expected_scores


def test_warning_based_graph_evidence():

    evidence = extract_graph_evidence(
        execute_scenario("api_timeout")
    )

    inventory = evidence["inventory-service"]

    assert inventory["reachable_error_count"] == 2

    assert inventory["graph_score"] == 10


def test_no_subsequent_errors():

    evidence = extract_graph_evidence(
        execute_scenario("database_failure")
    )

    gateway = evidence["api-gateway"]

    assert gateway["subsequent_error_services"] == []
    assert gateway["reachable_error_count"] == 0
    assert gateway["graph_score"] == 0


def test_graph_score_capping():

    logs = [
        {
            "trace_id": "trace-1",
            "service": f"service-{index}",
            "level": "ERROR",
            "message": "Operation failed",
            "timestamp": (
                f"2026-01-01T10:00:0{index}+00:00"
            )
        }
        for index in range(6)
    ]

    evidence = extract_graph_evidence(logs)

    origin = evidence["service-0"]

    assert origin["reachable_error_count"] == 5
    assert origin["graph_score"] == 15


def test_single_service_error():

    logs = [
        {
            "trace_id": "trace-1",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed",
            "timestamp": "2026-01-01T10:00:00+00:00"
        }
    ]

    evidence = extract_graph_evidence(logs)

    database = evidence["database-service"]

    assert database["in_degree"] == 0
    assert database["out_degree"] == 0
    assert database["reachable_services"] == []
    assert database["graph_score"] == 0


def test_unordered_logs():

    logs = execute_scenario("database_failure")

    original_evidence = extract_graph_evidence(logs)

    logs.reverse()

    reordered_evidence = extract_graph_evidence(logs)

    assert original_evidence == reordered_evidence