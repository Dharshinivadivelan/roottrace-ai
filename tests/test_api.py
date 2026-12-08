import pytest
from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_home_endpoint():

    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["project"] == "RootTrace AI"
    assert response.json()["status"] == "running"


def test_scenarios_endpoint():

    response = client.get("/scenarios")

    assert response.status_code == 200

    data = response.json()

    assert data["total_scenarios"] == 5
    assert "database_failure" in data["scenarios"]
    assert "successful_request" in data["scenarios"]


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
def test_simulate_endpoint(scenario_name, expected_count):

    response = client.get(f"/simulate/{scenario_name}")

    assert response.status_code == 200

    data = response.json()

    assert data["incident_type"] == scenario_name
    assert data["total_logs"] == expected_count
    assert len(data["logs"]) == expected_count


def test_simulate_invalid_scenario():

    response = client.get("/simulate/network_failure")

    assert response.status_code == 404


def test_dataset_endpoint():

    response = client.get(
        "/dataset/database_failure",
        params={"noise_count": 20}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["scenario"] == "database_failure"
    assert data["total_logs"] == 25
    assert data["incident_logs"] == 5
    assert data["background_logs"] == 20
    assert len(data["logs"]) == 25


def test_dataset_default_noise():

    response = client.get("/dataset/database_failure")

    assert response.status_code == 200
    assert response.json()["background_logs"] == 20


def test_dataset_zero_noise():

    response = client.get(
        "/dataset/database_failure",
        params={"noise_count": 0}
    )

    assert response.status_code == 200
    assert response.json()["total_logs"] == 5


@pytest.mark.parametrize("noise_count", [-5, 1001, "abc"])
def test_dataset_invalid_noise_count(noise_count):

    response = client.get(
        "/dataset/database_failure",
        params={"noise_count": noise_count}
    )

    assert response.status_code == 422


def test_dataset_invalid_scenario():

    response = client.get("/dataset/network_failure")

    assert response.status_code == 404