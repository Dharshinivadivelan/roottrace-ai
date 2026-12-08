import pytest

from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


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
def test_investigation_scenarios(scenario_name, expected_status):
    response = client.get(
        f"/investigate/{scenario_name}",
        params={"noise_count": 0}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["scenario"] == scenario_name
    assert data["investigation"]["summary"]["status"] == expected_status


@pytest.mark.parametrize(
    "scenario_name, expected_service, expected_score",
    [
        ("database_failure", "database-service", 105),
        ("payment_failure", "payment-service", 105),
        ("api_timeout", "inventory-service", 90)
    ]
)
def test_root_cause_identification(
    scenario_name, expected_service, expected_score
):
    response = client.get(
        f"/investigate/{scenario_name}"
    )

    assert response.status_code == 200

    summary = response.json()["investigation"]["summary"]
    candidate = summary["root_cause_candidates"][0]

    assert candidate["service"] == expected_service
    assert candidate["score"] == expected_score


def test_default_noise_count():
    response = client.get("/investigate/database_failure")

    assert response.status_code == 200

    data = response.json()

    assert data["background_logs"] == 20
    assert data["investigation"]["summary"]["total_logs"] == 25


def test_custom_noise_count():
    response = client.get(
        "/investigate/database_failure",
        params={"noise_count": 50}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["background_logs"] == 50
    assert data["investigation"]["summary"]["total_logs"] == 55


def test_zero_noise():
    response = client.get(
        "/investigate/database_failure",
        params={"noise_count": 0}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["background_logs"] == 0
    assert data["investigation"]["summary"]["total_logs"] == 5


def test_maximum_noise():
    response = client.get(
        "/investigate/api_timeout",
        params={"noise_count": 1000}
    )

    assert response.status_code == 200

    summary = response.json()["investigation"]["summary"]

    assert summary["total_logs"] == 1005
    assert summary["total_traces"] == 1001
    assert summary["failed_traces"] == 1


def test_invalid_scenario():
    response = client.get("/investigate/unknown_scenario")

    assert response.status_code == 404

    assert response.json()["detail"] == (
        "Invalid scenario: unknown_scenario"
    )


@pytest.mark.parametrize(
    "noise_count",
    [-1, 1001, "abc", "2.5"]
)
def test_invalid_noise_count(noise_count):
    response = client.get(
        "/investigate/database_failure",
        params={"noise_count": noise_count}
    )

    assert response.status_code == 422


def test_response_structure():

    response = client.get("/investigate/database_failure")

    assert response.status_code == 200

    data = response.json()

    assert set(data.keys()) == {
        "scenario",
        "background_logs",
        "investigation",
    }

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

    investigation = data["investigation"]

    assert set(investigation.keys()) == expected_keys

    assert isinstance(
        investigation["anomaly_detection"],
        dict,
    )

    assert "combined_status" in investigation["summary"]

def test_unique_investigation_ids():
    first = client.get("/investigate/database_failure")
    second = client.get("/investigate/database_failure")

    assert first.status_code == 200
    assert second.status_code == 200

    first_id = first.json()["investigation"]["investigation_id"]
    second_id = second.json()["investigation"]["investigation_id"]

    assert first_id != second_id


def test_module_consistency():
    response = client.get("/investigate/database_failure")

    assert response.status_code == 200

    investigation = response.json()["investigation"]

    failed_count = investigation["summary"]["failed_traces"]

    assert failed_count == (
        investigation["trace_analysis"]["failed_trace_count"]
    )

    assert failed_count == (
        investigation["failure_propagation"]["failed_trace_count"]
    )

    assert failed_count == (
        investigation["root_cause_ranking"]["investigated_trace_count"]
    )


def test_healthy_request_has_no_root_cause():
    response = client.get(
        "/investigate/successful_request",
        params={"noise_count": 0}
    )

    assert response.status_code == 200

    summary = response.json()["investigation"]["summary"]

    assert summary["status"] == "HEALTHY"
    assert summary["failed_traces"] == 0
    assert summary["root_cause_candidates"] == []


def test_backward_compatibility():
    response = client.get("/analyze/database_failure")

    assert response.status_code == 200

    data = response.json()

    assert "analysis" in data
    assert data["analysis"]["failed_trace_count"] == 1
