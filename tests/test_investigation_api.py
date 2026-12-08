import pytest

from fastapi.testclient import TestClient
from main import app


client = TestClient(app)


@pytest.mark.parametrize(
    "scenario_name, expected_logs, expected_failed",
    [
        ("database_failure", 25, 1),
        ("payment_failure", 27, 1),
        ("api_timeout", 25, 1),
        ("authentication_failure", 25, 0),
        ("successful_request", 26, 0)
    ]
)
def test_analyze_scenarios(
    scenario_name, expected_logs, expected_failed
):

    response = client.get(f"/analyze/{scenario_name}")

    assert response.status_code == 200

    data = response.json()
    analysis = data["analysis"]

    assert data["scenario"] == scenario_name
    assert analysis["total_input_logs"] == expected_logs
    assert analysis["total_traces"] == 21
    assert analysis["failed_trace_count"] == expected_failed


def test_custom_noise_count():

    response = client.get(
        "/analyze/database_failure?noise_count=50"
    )

    assert response.status_code == 200

    analysis = response.json()["analysis"]

    assert analysis["total_input_logs"] == 55
    assert analysis["total_traces"] == 51
    assert analysis["failed_trace_count"] == 1


def test_zero_noise():

    response = client.get(
        "/analyze/database_failure?noise_count=0"
    )

    assert response.status_code == 200

    analysis = response.json()["analysis"]

    assert analysis["total_input_logs"] == 5
    assert analysis["total_traces"] == 1
    assert analysis["failed_trace_count"] == 1


def test_invalid_scenario():

    response = client.get("/analyze/invalid_scenario")

    assert response.status_code == 404


@pytest.mark.parametrize(
    "noise_count",
    [-5, 1001, "abc"]
)
def test_invalid_noise_count(noise_count):

    response = client.get(
        f"/analyze/database_failure?noise_count={noise_count}"
    )

    assert response.status_code == 422


def test_analysis_response_structure():

    response = client.get("/analyze/database_failure")

    assert response.status_code == 200

    analysis = response.json()["analysis"]

    expected_keys = {
        "total_input_logs",
        "correlated_logs",
        "uncorrelated_logs",
        "total_traces",
        "failed_trace_count",
        "warning_trace_count",
        "healthy_trace_count",
        "failed_traces",
        "warning_traces",
        "healthy_traces"
    }

    assert expected_keys.issubset(analysis.keys())


def test_failed_trace_details():

    response = client.get("/analyze/database_failure")

    assert response.status_code == 200

    failed_trace = response.json()["analysis"]["failed_traces"][0]

    assert failed_trace["status"] == "FAILED"
    assert failed_trace["error_count"] == 3
    assert "database-service" in failed_trace["services"]


def test_classification_consistency():

    response = client.get("/analyze/database_failure")

    assert response.status_code == 200

    analysis = response.json()["analysis"]

    classified_count = (
        analysis["failed_trace_count"]
        + analysis["warning_trace_count"]
        + analysis["healthy_trace_count"]
    )

    assert classified_count == analysis["total_traces"]
