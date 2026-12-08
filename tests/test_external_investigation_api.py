from fastapi.testclient import TestClient

from main import app
from ingestion.ingestion_engine import MAX_BATCH_SIZE


client = TestClient(app)

ENDPOINT = "/investigate/logs"


def create_valid_log():
    return {
        "timestamp": "2026-12-08T10:00:00Z",
        "trace_id": "test-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed"
    }


def test_external_investigation_success():
    response = client.post(
        ENDPOINT,
        json={"logs": [create_valid_log()]}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["source"] == "external_logs"
    assert data["status"] == "SUCCESS"
    assert data["ingestion"]["summary"]["accepted_logs"] == 1
    assert data["investigation"]["summary"]["status"] == "FAILURE_DETECTED"


def test_root_cause_identification():
    response = client.post(
        ENDPOINT,
        json={"logs": [create_valid_log()]}
    )

    assert response.status_code == 200

    candidates = response.json()["investigation"]["summary"][
        "root_cause_candidates"
    ]

    assert len(candidates) == 1
    assert candidates[0]["service"] == "database-service"
    assert candidates[0]["score"] == 95


def test_alternative_field_normalization():
    logs = [
        {
            "time": "2026-12-08T10:00:00Z",
            "traceId": "alias-001",
            "service_name": "storage-service",
            "severity": "fatal",
            "msg": "Storage connection failed"
        }
    ]

    response = client.post(ENDPOINT, json={"logs": logs})

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "SUCCESS"

    candidate = data["investigation"]["root_cause_ranking"][
        "investigations"
    ][0]["top_candidate"]

    assert candidate["service"] == "storage-service"
    assert candidate["evidence"][0]["level"] == "ERROR"


def test_multi_service_investigation():
    events = [
        ("api-gateway", "INFO", "File upload request received"),
        ("upload-service", "INFO", "Uploading file to cloud storage"),
        ("storage-service", "ERROR", "Storage connection failed"),
        ("upload-service", "ERROR",
         "Upload failed because storage-service is unavailable"),
        ("api-gateway", "ERROR", "HTTP 503 Service Unavailable")
    ]

    logs = [
        {
            "timestamp": f"2026-12-08T10:00:0{i}Z",
            "trace_id": "upload-001",
            "service": service,
            "level": level,
            "message": message
        }
        for i, (service, level, message) in enumerate(events)
    ]

    response = client.post(ENDPOINT, json={"logs": logs})

    assert response.status_code == 200

    data = response.json()
    summary = data["investigation"]["summary"]
    candidate = summary["root_cause_candidates"][0]

    assert data["status"] == "SUCCESS"
    assert summary["total_logs"] == 5
    assert summary["total_services"] == 3
    assert summary["failed_traces"] == 1
    assert candidate["service"] == "storage-service"
    assert candidate["base_score"] == 115
    assert candidate["graph_score"] == 10
    assert candidate["score"] == 125


def test_partial_success():
    response = client.post(
        ENDPOINT,
        json={"logs": [create_valid_log(), {}, "invalid log"]}
    )

    assert response.status_code == 200

    data = response.json()
    summary = data["ingestion"]["summary"]

    assert data["status"] == "PARTIAL_SUCCESS"
    assert summary["total_received"] == 3
    assert summary["accepted_logs"] == 1
    assert summary["rejected_logs"] == 2
    assert summary["acceptance_rate"] == 33.33
    assert data["investigation"] is not None


def test_rejected_log_details():
    response = client.post(
        ENDPOINT,
        json={"logs": [create_valid_log(), {}, "invalid log"]}
    )

    assert response.status_code == 200

    rejected = response.json()["ingestion"]["rejected_logs"]

    assert rejected[0]["index"] == 1
    assert rejected[0]["error_type"] == "SCHEMA_VALIDATION_ERROR"

    assert rejected[1]["index"] == 2
    assert rejected[1]["error_type"] == "INVALID_LOG_TYPE"


def test_all_invalid_logs():
    response = client.post(
        ENDPOINT,
        json={"logs": [{}, "invalid log", None]}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "INGESTION_FAILED"
    assert data["ingestion"]["summary"]["status"] == "REJECTED"
    assert data["ingestion"]["summary"]["accepted_logs"] == 0
    assert data["ingestion"]["summary"]["rejected_logs"] == 3
    assert data["investigation"] is None


def test_empty_batch():
    response = client.post(ENDPOINT, json={"logs": []})

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "NO_DATA"
    assert data["ingestion"]["summary"]["status"] == "EMPTY_BATCH"
    assert data["ingestion"]["summary"]["total_received"] == 0
    assert data["investigation"] is None


def test_missing_trace_id():
    log = create_valid_log()
    del log["trace_id"]

    response = client.post(ENDPOINT, json={"logs": [log]})

    assert response.status_code == 200

    data = response.json()
    summary = data["investigation"]["summary"]

    assert data["status"] == "SUCCESS"
    assert summary["status"] == "INSUFFICIENT_DATA"
    assert summary["uncorrelated_logs"] == 1
    assert summary["root_cause_candidates"] == []


def test_healthy_external_logs():
    log = create_valid_log()
    log["level"] = "INFO"
    log["message"] = "Database connection successful"

    response = client.post(ENDPOINT, json={"logs": [log]})

    assert response.status_code == 200

    summary = response.json()["investigation"]["summary"]

    assert summary["status"] == "HEALTHY"
    assert summary["failed_traces"] == 0
    assert summary["root_cause_candidates"] == []


def test_missing_logs_field():
    response = client.post(ENDPOINT, json={})

    assert response.status_code == 422
    assert response.json()["detail"][0]["type"] == "missing"


def test_invalid_batch_type():
    response = client.post(
        ENDPOINT,
        json={"logs": "invalid batch"}
    )

    assert response.status_code == 422
    assert response.json()["detail"][0]["type"] == "list_type"


def test_null_batch():
    response = client.post(ENDPOINT, json={"logs": None})

    assert response.status_code == 422


def test_unexpected_request_field():
    response = client.post(
        ENDPOINT,
        json={"logs": [], "unknown_field": "test"}
    )

    assert response.status_code == 422
    assert response.json()["detail"][0]["type"] == "extra_forbidden"


def test_maximum_batch_size():
    response = client.post(
        ENDPOINT,
        json={"logs": [{}] * (MAX_BATCH_SIZE + 1)}
    )

    assert response.status_code == 422


def test_exact_maximum_batch_size():
    response = client.post(
        ENDPOINT,
        json={"logs": [{}] * MAX_BATCH_SIZE}
    )

    assert response.status_code == 200

    summary = response.json()["ingestion"]["summary"]

    assert summary["total_received"] == MAX_BATCH_SIZE
    assert summary["rejected_logs"] == MAX_BATCH_SIZE


def test_investigation_metadata():
    response = client.post(
        ENDPOINT,
        json={"logs": [create_valid_log()]}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["ingestion"]["ingestion_id"]
    assert data["ingestion"]["ingested_at"]
    assert data["investigation"]["investigation_id"]
    assert data["investigation"]["investigated_at"]
    assert data["total_processing_time_ms"] >= 0


def test_existing_simulation_endpoint():
    response = client.get("/simulate/database_failure")

    assert response.status_code == 200
    assert response.json()["incident_type"] == "database_failure"


def test_existing_investigation_endpoint():
    response = client.get(
        "/investigate/database_failure",
        params={"noise_count": 0}
    )

    assert response.status_code == 200

    summary = response.json()["investigation"]["summary"]

    assert summary["status"] == "FAILURE_DETECTED"


def test_external_endpoint_registered():
    response = client.get("/openapi.json")

    assert response.status_code == 200
    assert ENDPOINT in response.json()["paths"]
    assert "post" in response.json()["paths"][ENDPOINT]