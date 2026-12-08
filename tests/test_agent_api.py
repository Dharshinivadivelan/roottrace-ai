import json
import pytest

from fastapi.testclient import TestClient

from main import app

from agents.llm_provider import (
    DisabledLLMProvider,
)

from ingestion.file_parser import MAX_FILE_SIZE


client = TestClient(app)


@pytest.fixture(autouse=True)
def disable_external_llm(monkeypatch):

    monkeypatch.setattr(
        "agents.agent_api.create_llm_provider",

        lambda: DisabledLLMProvider(),
    )


@pytest.fixture
def valid_logs():

    return [
        {
            "timestamp": "2026-01-01T10:00:00Z",
            "trace_id": "trace-001",
            "service": "api-gateway",
            "level": "INFO",
            "message": "Request received",
        },
        {
            "timestamp": "2026-01-01T10:00:01Z",
            "trace_id": "trace-001",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed",
        },
        {
            "timestamp": "2026-01-01T10:00:02Z",
            "trace_id": "trace-001",
            "service": "api-gateway",
            "level": "ERROR",
            "message": "HTTP 503",
        },
    ]


# -------------------------------------------------
# Agent status tests
# -------------------------------------------------

def test_agent_status():

    response = client.get("/agents/status")

    assert response.status_code == 200

    assert response.json()["status"] == "AVAILABLE"


def test_active_agent_pipeline():

    data = client.get("/agents/status").json()

    assert len(data["active_pipeline"]) == 6


def test_automatic_remediation_disabled():

    data = client.get("/agents/status").json()

    assert data["capabilities"][
        "automatic_remediation"
    ] is False


def test_agent_provider_information():

    data = client.get("/agents/status").json()

    assert "llm_provider" in data


# -------------------------------------------------
# Simulated investigation tests
# -------------------------------------------------

@pytest.mark.parametrize(
    "scenario",
    [
        "database_failure",
        "payment_failure",
        "api_timeout",
        "authentication_failure",
        "successful_request",
    ],
)
def test_valid_scenarios(scenario):

    response = client.get(
        f"/agents/investigate/{scenario}",

        params={
            "noise_count": 0,
            "max_iterations": 1,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["scenario"] == scenario

    assert data["investigation"]["status"] in {
        "COMPLETED",
        "PARTIAL",
    }

    assert data["investigation"]["final_report"] is not None


def test_invalid_scenario():

    response = client.get(
        "/agents/investigate/unknown_scenario"
    )

    assert response.status_code == 404


@pytest.mark.parametrize(
    "iterations",
    [0, -1, 11],
)
def test_invalid_iterations(iterations):

    response = client.get(
        "/agents/investigate/database_failure",

        params={
            "max_iterations": iterations
        },
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "noise_count",
    [-1, 1001],
)
def test_invalid_noise_count(noise_count):

    response = client.get(
        "/agents/investigate/database_failure",

        params={
            "noise_count": noise_count
        },
    )

    assert response.status_code == 422


def test_iteration_limit():

    response = client.get(
        "/agents/investigate/database_failure",

        params={
            "noise_count": 0,
            "max_iterations": 1,
        },
    )

    assert response.status_code == 200

    assert response.json()["investigation"][
        "iterations_completed"
    ] == 1


# -------------------------------------------------
# External logs tests
# -------------------------------------------------

def test_external_logs(valid_logs):

    response = client.post(
        "/agents/investigate/logs",

        json={
            "logs": valid_logs,
            "max_iterations": 1,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["source"] == "external_logs"

    assert data["investigation"] is not None

    assert data["status"] in {
        "SUCCESS",
        "PARTIAL_SUCCESS",
    }


def test_external_logs_ingestion(valid_logs):

    response = client.post(
        "/agents/investigate/logs",

        json={
            "logs": valid_logs,
            "max_iterations": 1,
        },
    )

    assert response.status_code == 200

    summary = response.json()["ingestion"]["summary"]

    assert summary["accepted_logs"] == 3

    assert summary["rejected_logs"] == 0


def test_empty_external_logs():

    response = client.post(
        "/agents/investigate/logs",

        json={"logs": []},
    )

    assert response.status_code == 200

    assert response.json()["status"] == "NO_DATA"

    assert response.json()["investigation"] is None


def test_all_invalid_logs():

    response = client.post(
        "/agents/investigate/logs",

        json={
            "logs": [
                {},
                "invalid",
                None,
            ]
        },
    )

    assert response.status_code == 200

    assert response.json()["status"] == (
        "INGESTION_FAILED"
    )


def test_partial_log_ingestion(valid_logs):

    logs = valid_logs + [{}]

    response = client.post(
        "/agents/investigate/logs",

        json={
            "logs": logs,
            "max_iterations": 1,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "PARTIAL_SUCCESS"

    assert data["ingestion"]["summary"][
        "rejected_logs"
    ] == 1


def test_missing_logs():

    response = client.post(
        "/agents/investigate/logs",

        json={},
    )

    assert response.status_code == 422


def test_invalid_logs_type():

    response = client.post(
        "/agents/investigate/logs",

        json={"logs": "invalid"},
    )

    assert response.status_code == 422


def test_unknown_request_fields():

    response = client.post(
        "/agents/investigate/logs",

        json={
            "logs": [],
            "unknown_field": True,
        },
    )

    assert response.status_code == 422


def test_invalid_external_iterations():

    response = client.post(
        "/agents/investigate/logs",

        json={
            "logs": [],
            "max_iterations": 20,
        },
    )

    assert response.status_code == 422


# -------------------------------------------------
# File upload tests
# -------------------------------------------------

def test_valid_file_upload(valid_logs):

    response = client.post(
        "/agents/investigate/file",

        params={"max_iterations": 1},

        files={
            "file": (
                "logs.json",

                json.dumps(valid_logs).encode(),

                "application/json",
            )
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["source"] == "uploaded_file"

    assert data["file"]["total_logs"] == 3

    assert data["investigation"] is not None


def test_wrapped_json_upload(valid_logs):

    response = client.post(
        "/agents/investigate/file",

        params={"max_iterations": 1},

        files={
            "file": (
                "logs.json",

                json.dumps(
                    {"logs": valid_logs}
                ).encode(),

                "application/json",
            )
        },
    )

    assert response.status_code == 200

    assert response.json()["file"]["total_logs"] == 3


def test_invalid_file_extension():

    response = client.post(
        "/agents/investigate/file",

        files={
            "file": (
                "logs.txt",
                b"[]",
                "text/plain",
            )
        },
    )

    assert response.status_code == 415


def test_invalid_json_file():

    response = client.post(
        "/agents/investigate/file",

        files={
            "file": (
                "logs.json",
                b"invalid json",
                "application/json",
            )
        },
    )

    assert response.status_code == 400


def test_empty_file():

    response = client.post(
        "/agents/investigate/file",

        files={
            "file": (
                "logs.json",
                b"",
                "application/json",
            )
        },
    )

    assert response.status_code == 400


def test_empty_json_array_file():

    response = client.post(
        "/agents/investigate/file",

        files={
            "file": (
                "logs.json",
                b"[]",
                "application/json",
            )
        },
    )

    assert response.status_code == 200

    assert response.json()["status"] == "NO_DATA"


def test_oversized_file():

    response = client.post(
        "/agents/investigate/file",

        files={
            "file": (
                "logs.json",

                b"x" * (MAX_FILE_SIZE + 1),

                "application/json",
            )
        },
    )

    assert response.status_code == 413


def test_missing_file():

    response = client.post(
        "/agents/investigate/file"
    )

    assert response.status_code == 422


# -------------------------------------------------
# Error handling
# -------------------------------------------------

def test_internal_error_sanitization(
    monkeypatch,
    valid_logs,
):

    def broken_engine():

        raise RuntimeError(
            "Sensitive internal information"
        )

    monkeypatch.setattr(
        "agents.agent_api.create_engine",

        broken_engine,
    )

    response = client.post(
        "/agents/investigate/logs",

        json={
            "logs": valid_logs,
            "max_iterations": 1,
        },
    )

    assert response.status_code == 500

    assert "Sensitive internal information" not in (
        response.text
    )


# -------------------------------------------------
# Backward compatibility
# -------------------------------------------------

def test_existing_root_endpoint():

    response = client.get("/")

    assert response.status_code == 200


def test_existing_scenarios_endpoint():

    response = client.get("/scenarios")

    assert response.status_code == 200


def test_openapi_agent_routes():

    response = client.get("/openapi.json")

    assert response.status_code == 200

    paths = response.json()["paths"]

    assert "/agents/status" in paths

    assert "/agents/investigate/logs" in paths

    assert "/agents/investigate/file" in paths

    assert "/agents/investigate/{scenario_name}" in paths