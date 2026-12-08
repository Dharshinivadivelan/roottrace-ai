import pytest

from investigation.root_cause_ranker import rank_root_causes
from investigation.failure_propagation import analyze_failure_propagation
from simulator.scenario_registry import execute_scenario
from simulator.dataset_generator import generate_mixed_dataset


def test_empty_dataset():

    result = rank_root_causes([])

    assert result == {
        "ranking_method": "hybrid_evidence_v1",
        "total_traces": 0,
        "investigated_trace_count": 0,
        "investigations": []
    }

@pytest.mark.parametrize(
    "scenario_name, expected_service, expected_score",
    [
        ("database_failure", "database-service", 105),
        ("payment_failure", "payment-service", 105),
        ("api_timeout", "inventory-service", 90)
    ]
)

def test_top_root_cause(
    scenario_name, expected_service, expected_score
):

    logs = execute_scenario(scenario_name)

    result = rank_root_causes(logs)

    assert result["investigated_trace_count"] == 1

    candidate = result["investigations"][0]["top_candidate"]

    assert candidate["service"] == expected_service
    assert candidate["score"] == expected_score
    assert candidate["rank"] == 1


@pytest.mark.parametrize(
    "scenario_name",
    [
        "authentication_failure",
        "successful_request"
    ]
)
def test_non_failed_scenarios(scenario_name):

    result = rank_root_causes(
        execute_scenario(scenario_name)
    )

    assert result["investigated_trace_count"] == 0
    assert result["investigations"] == []


def test_candidate_count():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    investigation = result["investigations"][0]

    assert investigation["total_candidates"] == 3
    assert len(investigation["ranked_candidates"]) == 3


def test_descending_score_order():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    candidates = result["investigations"][0]["ranked_candidates"]

    scores = [
        candidate["score"]
        for candidate in candidates
    ]

    assert scores == sorted(scores, reverse=True)


def test_rank_assignment():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    candidates = result["investigations"][0]["ranked_candidates"]

    assert [
        candidate["rank"]
        for candidate in candidates
    ] == [1, 2, 3]


def test_explainability():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    candidate = result["investigations"][0]["top_candidate"]

    assert candidate["reasons"]
    assert candidate["evidence"]

    assert "Direct failure indicator detected (+30)" in (
        candidate["reasons"]
    )


def test_warning_based_root_cause():

    result = rank_root_causes(
        execute_scenario("api_timeout")
    )

    candidate = result["investigations"][0]["top_candidate"]

    assert candidate["service"] == "inventory-service"
    assert candidate["error_count"] == 0
    assert candidate["warning_count"] == 1


def test_cross_service_reference():

    result = rank_root_causes(
        execute_scenario("api_timeout")
    )

    candidate = result["investigations"][0]["top_candidate"]

    assert "Referenced in another service's error (+20)" in (
        candidate["reasons"]
    )


def test_gateway_penalty():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    candidates = result["investigations"][0]["ranked_candidates"]

    gateway = next(
        candidate for candidate in candidates
        if candidate["service"] == "api-gateway"
    )

    assert gateway["score"] == -10

    assert "Generic HTTP failure signal (-20)" in (
        gateway["reasons"]
    )


def test_error_score_capping():

    logs = [
        {
            "trace_id": "trace-1",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed",
            "timestamp": "2026-01-01T10:00:00+00:00"
        }
        for _ in range(10)
    ]

    result = rank_root_causes(logs)

    candidate = result["investigations"][0]["top_candidate"]

    assert candidate["error_count"] == 10
    assert candidate["score"] == 115

    assert "ERROR event evidence (+30)" in candidate["reasons"]


def test_warning_score_capping():

    logs = [
        {
            "trace_id": "trace-1",
            "service": "inventory-service",
            "level": "WARNING",
            "message": "High latency detected",
            "timestamp": "2026-01-01T10:00:00+00:00"
        }
        for _ in range(10)
    ]

    logs.append({
        "trace_id": "trace-1",
        "service": "product-service",
        "level": "ERROR",
        "message": "Inventory service request timed out",
        "timestamp": "2026-01-01T10:00:01+00:00"
    })

    result = rank_root_causes(logs)

    candidate = result["investigations"][0]["top_candidate"]

    assert candidate["service"] == "inventory-service"
    assert candidate["warning_count"] == 10
    assert candidate["score"] == 90
    assert "WARNING event evidence (+10)" in candidate["reasons"]


def test_improvement_over_first_error():

    logs = execute_scenario("api_timeout")

    propagation = analyze_failure_propagation(logs)

    ranking = rank_root_causes(logs)

    first_error_candidate = (
        propagation["failed_traces"][0]["origin_candidate"]
    )

    ranked_candidate = (
        ranking["investigations"][0]["top_candidate"]["service"]
    )

    assert first_error_candidate == "product-service"
    assert ranked_candidate == "inventory-service"


def test_background_noise_isolation():

    logs = generate_mixed_dataset("api_timeout", 1000)

    result = rank_root_causes(logs)

    assert result["total_traces"] == 1001
    assert result["investigated_trace_count"] == 1

    candidate = result["investigations"][0]["top_candidate"]

    assert candidate["service"] == "inventory-service"
    assert candidate["score"] == 90


def test_multiple_independent_failures():

    logs = (
        execute_scenario("database_failure")
        + execute_scenario("payment_failure")
        + execute_scenario("api_timeout")
    )

    result = rank_root_causes(logs)

    assert result["total_traces"] == 3
    assert result["investigated_trace_count"] == 3

    services = {
        investigation["top_candidate"]["service"]
        for investigation in result["investigations"]
    }

    assert services == {
        "database-service",
        "payment-service",
        "inventory-service"
    }


def test_unordered_logs():

    logs = execute_scenario("api_timeout")

    original_result = rank_root_causes(logs)

    logs.reverse()

    reordered_result = rank_root_causes(logs)

    assert original_result == reordered_result


def test_missing_trace_id():

    logs = [
        {
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed",
            "timestamp": "2026-01-01T10:00:00+00:00"
        }
    ]

    result = rank_root_causes(logs)

    assert result["total_traces"] == 0
    assert result["investigated_trace_count"] == 0


def test_deterministic_tie_breaking():

    logs = [
        {
            "trace_id": "trace-1",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed",
            "timestamp": "2026-01-01T10:00:00+00:00"
        },
        {
            "trace_id": "trace-1",
            "service": "z-service",
            "level": "ERROR",
            "message": "Operation failed",
            "timestamp": "2026-01-01T10:00:01+00:00"
        },
        {
            "trace_id": "trace-1",
            "service": "a-service",
            "level": "ERROR",
            "message": "Operation failed",
            "timestamp": "2026-01-01T10:00:01+00:00"
        }
    ]

    result = rank_root_causes(logs)

    candidates = result["investigations"][0]["ranked_candidates"]

    assert candidates[1]["score"] == candidates[2]["score"]
    assert candidates[1]["service"] == "a-service"
    assert candidates[2]["service"] == "z-service"
def test_ranking_method():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    assert result["ranking_method"] == "hybrid_evidence_v1"


@pytest.mark.parametrize(
    "scenario_name, base_score, graph_score, final_score",
    [
        ("database_failure", 95, 10, 105),
        ("payment_failure", 95, 10, 105),
        ("api_timeout", 80, 10, 90)
    ]
)
def test_hybrid_score_breakdown(
    scenario_name, base_score, graph_score, final_score
):

    result = rank_root_causes(
        execute_scenario(scenario_name)
    )

    candidate = result["investigations"][0]["top_candidate"]

    assert candidate["base_score"] == base_score
    assert candidate["graph_score"] == graph_score
    assert candidate["score"] == final_score


def test_combined_score_consistency():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    candidates = result["investigations"][0]["ranked_candidates"]

    for candidate in candidates:

        assert candidate["score"] == (
            candidate["base_score"]
            + candidate["graph_score"]
        )


def test_graph_evidence_explanation():

    result = rank_root_causes(
        execute_scenario("api_timeout")
    )

    candidate = result["investigations"][0]["top_candidate"]

    assert "Reachable subsequent error services (+10)" in (
        candidate["reasons"]
    )


def test_graph_evidence_details():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    candidate = result["investigations"][0]["top_candidate"]

    graph = candidate["graph_evidence"]

    assert graph["in_degree"] == 1
    assert graph["out_degree"] == 1
    assert graph["reachable_error_count"] == 2

    assert graph["reachable_error_services"] == [
        "api-gateway",
        "order-service"
    ]


def test_zero_graph_score():

    result = rank_root_causes(
        execute_scenario("database_failure")
    )

    candidates = result["investigations"][0]["ranked_candidates"]

    gateway = next(
        candidate for candidate in candidates
        if candidate["service"] == "api-gateway"
    )

    assert gateway["graph_score"] == 0
    assert gateway["base_score"] == -10
    assert gateway["score"] == -10


def test_graph_evidence_trace_isolation():

    logs = (
        execute_scenario("database_failure")
        + execute_scenario("api_timeout")
    )

    result = rank_root_causes(logs)

    assert result["investigated_trace_count"] == 2

    candidates = {
        investigation["top_candidate"]["service"]:
        investigation["top_candidate"]
        for investigation in result["investigations"]
    }

    database = candidates["database-service"]
    inventory = candidates["inventory-service"]

    assert database["graph_score"] == 10
    assert inventory["graph_score"] == 10

    assert database["graph_evidence"]["reachable_error_services"] == [
        "api-gateway",
        "order-service"
    ]

    assert inventory["graph_evidence"]["reachable_error_services"] == [
        "api-gateway",
        "product-service"
    ]