import json

import pytest
from fastapi.testclient import TestClient

from main import app

from investigation.investigation_status import (
    determine_combined_status,
)

from simulator.scenario_registry import (
    execute_scenario,
)


client = TestClient(app)


# Combined investigation status tests

@pytest.mark.parametrize(
    "existing_status,ml_status,expected",
    [
        (
            "HEALTHY",
            "ANOMALIES_DETECTED",
            "ANOMALIES_DETECTED",
        ),
        (
            "FAILURE_DETECTED",
            "NO_ANOMALIES_DETECTED",
            "FAILURE_DETECTED",
        ),
        (
            "HEALTHY",
            "NO_ANOMALIES_DETECTED",
            "HEALTHY",
        ),
        (
            "HEALTHY",
            "MODEL_UNAVAILABLE",
            "ML_ANALYSIS_INCOMPLETE",
        ),
        (
            "WARNING_DETECTED",
            "NO_ANOMALIES_DETECTED",
            "WARNING_DETECTED",
        ),
        (
            "NO_DATA",
            "NO_DATA",
            "NO_DATA",
        ),
        (
            "INSUFFICIENT_DATA",
            "INSUFFICIENT_DATA",
            "INSUFFICIENT_DATA",
        ),
        (
            "INCOMPLETE_DATA",
            "NO_ANOMALIES_DETECTED",
            "INCOMPLETE_DATA",
        ),
        (
            "FAILURE_DETECTED",
            "MODEL_UNAVAILABLE",
            "FAILURE_DETECTED",
        ),
        (
            "HEALTHY",
            "INSUFFICIENT_DATA",
            "ML_ANALYSIS_INCOMPLETE",
        ),
    ],
)
def test_combined_status(
    existing_status,
    ml_status,
    expected,
):

    result = determine_combined_status(
        existing_status,
        {"status": ml_status},
    )

    assert result == expected


# ML model information endpoint

def test_model_information_endpoint():

    response = client.get("/ml/model")

    assert response.status_code in {200, 503}

    if response.status_code == 200:

        result = response.json()

        assert result["status"] == "AVAILABLE"

        assert "algorithm" in result

        assert "threshold" in result

        assert "model_version" in result

        assert "feature_names" in result

        assert len(result["feature_names"]) > 0

    else:

        assert "detail" in response.json()


# Standalone anomaly detection endpoint

def test_anomaly_detection_endpoint():

    logs = execute_scenario(
        "successful_request"
    )

    response = client.post(
        "/ml/analyze",
        json={"logs": logs},
    )

    assert response.status_code == 200

    result = response.json()

    assert result["source"] == "external_logs"

    assert "anomaly_detection" in result

    assert "ingestion_summary" in result

    assert "rejected_logs" in result

    assert isinstance(
        result["anomaly_detection"],
        dict,
    )


# Invalid request validation

def test_invalid_anomaly_request():

    response = client.post(
        "/ml/analyze",
        json={"logs": "invalid"},
    )

    assert response.status_code == 422


def test_missing_logs_field():

    response = client.post(
        "/ml/analyze",
        json={},
    )

    assert response.status_code == 422


def test_unexpected_request_field():

    response = client.post(
        "/ml/analyze",
        json={
            "logs": [],
            "unexpected_field": True,
        },
    )

    assert response.status_code == 422


def test_empty_anomaly_request():

    response = client.post(
        "/ml/analyze",
        json={"logs": []},
    )

    assert response.status_code == 200

    result = response.json()

    assert result["anomaly_detection"]["status"] in {
        "NO_DATA",
        "MODEL_UNAVAILABLE",
    }


# Simulation investigation integration

def test_simulation_ml_integration():

    response = client.get(
        "/investigate/database_failure",
        params={"noise_count": 0},
    )

    assert response.status_code == 200

    result = response.json()

    assert "investigation" in result

    investigation = result["investigation"]

    assert "anomaly_detection" in investigation

    assert isinstance(
        investigation["anomaly_detection"],
        dict,
    )

    assert "combined_status" in investigation["summary"]

    assert (
        investigation["summary"]["combined_status"]
        == "FAILURE_DETECTED"
    )


# Successful request investigation

def test_successful_request_ml_integration():

    response = client.get(
        "/investigate/successful_request",
        params={"noise_count": 0},
    )

    assert response.status_code == 200

    investigation = response.json()["investigation"]

    assert investigation["summary"]["status"] == "HEALTHY"

    assert "anomaly_detection" in investigation

    assert investigation["summary"]["combined_status"] in {
        "HEALTHY",
        "ANOMALIES_DETECTED",
        "ML_ANALYSIS_INCOMPLETE",
    }


# External logs investigation integration

def test_external_logs_ml_integration():

    logs = execute_scenario(
        "successful_request"
    )

    response = client.post(
        "/investigate/logs",
        json={"logs": logs},
    )

    assert response.status_code == 200

    result = response.json()

    assert "investigation" in result

    investigation = result["investigation"]

    assert "anomaly_detection" in investigation

    assert isinstance(
        investigation["anomaly_detection"],
        dict,
    )

    assert "combined_status" in investigation["summary"]


# File upload investigation integration

def test_file_upload_ml_integration():

    logs = execute_scenario(
        "successful_request"
    )

    response = client.post(
        "/investigate/file",
        files={
            "file": (
                "application_logs.json",
                json.dumps(logs).encode("utf-8"),
                "application/json",
            )
        },
    )

    assert response.status_code == 200

    result = response.json()

    assert result["source"] == "uploaded_file"

    assert "investigation" in result

    investigation = result["investigation"]

    assert "anomaly_detection" in investigation

    assert isinstance(
        investigation["anomaly_detection"],
        dict,
    )

    assert "combined_status" in investigation["summary"]