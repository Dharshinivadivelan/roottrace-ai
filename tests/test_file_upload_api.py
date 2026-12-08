import json

import pytest
from fastapi.testclient import TestClient

from main import app
from ingestion.file_parser import MAX_FILE_SIZE
from ingestion.ingestion_engine import MAX_BATCH_SIZE


client = TestClient(app)

ENDPOINT = "/investigate/file"


# ==========================================
# Helper Functions
# ==========================================

def create_valid_log():
    return {
        "timestamp": "2026-12-08T10:00:00Z",
        "trace_id": "test-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed",
    }


def upload_file(
    filename,
    content,
    content_type="application/json",
):
    return client.post(
        ENDPOINT,
        files={
            "file": (
                filename,
                content,
                content_type,
            )
        },
    )


def upload_json(data, filename="logs.json"):
    content = json.dumps(data).encode("utf-8")
    return upload_file(filename, content)


# ==========================================
# Successful File Upload Tests
# ==========================================

def test_upload_valid_json_array():
    response = upload_json([create_valid_log()])

    assert response.status_code == 200

    data = response.json()

    assert data["source"] == "uploaded_file"
    assert data["status"] == "SUCCESS"
    assert data["ingestion"]["summary"]["accepted_logs"] == 1


def test_upload_wrapped_json():
    response = upload_json({
        "logs": [create_valid_log()]
    })

    assert response.status_code == 200
    assert response.json()["status"] == "SUCCESS"


def test_upload_file_metadata():
    logs = [create_valid_log()]
    content = json.dumps(logs).encode("utf-8")

    response = upload_file(
        "application_logs.json",
        content,
    )

    assert response.status_code == 200

    metadata = response.json()["file"]

    assert metadata["filename"] == "application_logs.json"
    assert metadata["size_bytes"] == len(content)
    assert metadata["total_logs"] == 1
    assert metadata["format"] == "json"


def test_upload_uppercase_extension():
    response = upload_json(
        [create_valid_log()],
        filename="LOGS.JSON",
    )

    assert response.status_code == 200


def test_upload_utf8_bom():
    content = json.dumps(
        [create_valid_log()]
    ).encode("utf-8-sig")

    response = upload_file("logs.json", content)

    assert response.status_code == 200
    assert response.json()["status"] == "SUCCESS"


# ==========================================
# Investigation Tests
# ==========================================

def test_upload_detects_failure():
    response = upload_json([create_valid_log()])

    assert response.status_code == 200

    summary = response.json()["investigation"]["summary"]

    assert summary["status"] == "FAILURE_DETECTED"
    assert summary["failed_traces"] == 1


def test_upload_identifies_root_cause():
    response = upload_json([create_valid_log()])

    candidates = response.json()[
        "investigation"
    ]["summary"]["root_cause_candidates"]

    assert response.status_code == 200
    assert candidates[0]["service"] == "database-service"
    assert candidates[0]["score"] == 95


def test_upload_healthy_application():
    log = create_valid_log()

    log["level"] = "INFO"
    log["message"] = "Database query successful"

    response = upload_json([log])

    assert response.status_code == 200

    summary = response.json()["investigation"]["summary"]

    assert summary["status"] == "HEALTHY"
    assert summary["healthy_traces"] == 1
    assert summary["failed_traces"] == 0
    assert summary["root_cause_candidates"] == []


def test_upload_normalizes_alternative_fields():
    logs = [
        {
            "time": "2026-12-08T10:00:00Z",
            "traceId": "test-002",
            "service_name": "storage-service",
            "severity": "fatal",
            "msg": "Storage connection failed",
        }
    ]

    response = upload_json(logs)

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "SUCCESS"
    assert data["ingestion"]["summary"]["accepted_logs"] == 1

    first_error = data["investigation"][
        "failure_propagation"
    ]["failed_traces"][0]["first_error"]

    assert first_error["level"] == "ERROR"
    assert first_error["service"] == "storage-service"


def test_upload_failure_propagation():
    logs = [
        create_valid_log(),
        {
            "timestamp": "2026-12-08T10:00:01Z",
            "trace_id": "test-001",
            "service": "api-gateway",
            "level": "ERROR",
            "message": "HTTP 503 Service Unavailable",
        },
    ]

    response = upload_json(logs)

    assert response.status_code == 200

    investigation = response.json()["investigation"]

    propagation = investigation[
        "failure_propagation"
    ]["failed_traces"][0]

    assert propagation["origin_candidate"] == "database-service"
    assert propagation["affected_service_count"] == 2
    assert propagation["propagation_duration_ms"] == 1000

    candidates = investigation[
        "summary"
    ]["root_cause_candidates"]

    assert candidates[0]["score"] == 100


# ==========================================
# Partial Success and Empty Dataset Tests
# ==========================================

def test_upload_mixed_valid_and_invalid_logs():
    logs = [
        create_valid_log(),
        {},
        "invalid log",
        None,
    ]

    response = upload_json(logs)

    assert response.status_code == 200

    data = response.json()
    summary = data["ingestion"]["summary"]

    assert data["status"] == "PARTIAL_SUCCESS"
    assert summary["total_received"] == 4
    assert summary["accepted_logs"] == 1
    assert summary["rejected_logs"] == 3
    assert summary["acceptance_rate"] == 25
    assert data["investigation"] is not None


def test_upload_rejected_log_indexes():
    response = upload_json([
        create_valid_log(),
        {},
        None,
    ])

    assert response.status_code == 200

    rejected = response.json()["ingestion"]["rejected_logs"]

    assert rejected[0]["index"] == 1
    assert rejected[1]["index"] == 2


def test_upload_all_invalid_logs():
    response = upload_json([{}, None, "invalid"])

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "INGESTION_FAILED"
    assert data["ingestion"]["summary"]["accepted_logs"] == 0
    assert data["investigation"] is None


@pytest.mark.parametrize(
    "payload",
    [
        [],
        {"logs": []},
    ],
)
def test_upload_empty_dataset(payload):
    response = upload_json(payload)

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "NO_DATA"
    assert data["ingestion"]["summary"]["status"] == "EMPTY_BATCH"
    assert data["investigation"] is None


def test_upload_log_without_trace_id():
    log = create_valid_log()
    del log["trace_id"]

    response = upload_json([log])

    assert response.status_code == 200

    data = response.json()

    assert data["ingestion"]["summary"]["uncorrelated_logs"] == 1
    assert data["investigation"]["summary"]["status"] == "INSUFFICIENT_DATA"


# ==========================================
# Unsupported File Format Tests
# ==========================================

@pytest.mark.parametrize(
    "filename",
    [
        "logs.txt",
        "logs.csv",
        "logs.xml",
        "logs.pdf",
        "logs.jsonl",
        "logs",
    ],
)
def test_upload_unsupported_file_format(filename):
    response = upload_file(filename, b"[]")

    assert response.status_code == 415

    assert response.json()["detail"]["error_code"] == (
        "UNSUPPORTED_FILE_FORMAT"
    )


# ==========================================
# Invalid File Content Tests
# ==========================================

def test_upload_empty_file():
    response = upload_file("empty.json", b"")

    assert response.status_code == 400
    assert response.json()["detail"]["error_code"] == "EMPTY_FILE"


@pytest.mark.parametrize(
    "content",
    [
        b"{",
        b"[",
        b'{"logs": [}',
        b"not valid json",
    ],
)
def test_upload_malformed_json(content):
    response = upload_file("logs.json", content)

    assert response.status_code == 400
    assert response.json()["detail"]["error_code"] == "INVALID_JSON"


def test_upload_invalid_encoding():
    response = upload_file(
        "logs.json",
        b"\xff\xfe\xfa",
    )

    assert response.status_code == 400
    assert response.json()["detail"]["error_code"] == "INVALID_ENCODING"


# ==========================================
# JSON Structure Validation Tests
# ==========================================

def test_upload_missing_logs_field():
    response = upload_json({"events": []})

    assert response.status_code == 422

    assert response.json()["detail"]["error_code"] == (
        "MISSING_LOGS_FIELD"
    )


def test_upload_unexpected_fields():
    response = upload_json({
        "logs": [],
        "extra": True,
    })

    assert response.status_code == 422

    assert response.json()["detail"]["error_code"] == (
        "INVALID_JSON_STRUCTURE"
    )


@pytest.mark.parametrize(
    "payload",
    [
        123,
        "hello",
        True,
        None,
    ],
)
def test_upload_invalid_top_level_structure(payload):
    response = upload_json(payload)

    assert response.status_code == 422

    assert response.json()["detail"]["error_code"] == (
        "INVALID_JSON_STRUCTURE"
    )


@pytest.mark.parametrize(
    "value",
    [
        "hello",
        123,
        {},
        None,
    ],
)
def test_upload_invalid_logs_type(value):
    response = upload_json({"logs": value})

    assert response.status_code == 422

    assert response.json()["detail"]["error_code"] == (
        "INVALID_LOGS_TYPE"
    )


# ==========================================
# File Size Boundary Tests
# ==========================================

def test_upload_exact_maximum_file_size():
    content = b"[]" + b" " * (MAX_FILE_SIZE - 2)

    response = upload_file("logs.json", content)

    assert response.status_code == 200
    assert response.json()["file"]["size_bytes"] == MAX_FILE_SIZE


def test_upload_exceeds_maximum_file_size():
    content = b"[]" + b" " * (MAX_FILE_SIZE - 1)

    response = upload_file("logs.json", content)

    assert response.status_code == 413

    assert response.json()["detail"]["error_code"] == (
        "FILE_TOO_LARGE"
    )


# ==========================================
# Batch Size Boundary Tests
# ==========================================

def test_upload_exact_maximum_batch_size():
    log = create_valid_log()
    log["level"] = "INFO"
    log["message"] = "Operation successful"

    logs = [log.copy() for _ in range(MAX_BATCH_SIZE)]

    response = upload_json(logs)

    assert response.status_code == 200

    summary = response.json()["ingestion"]["summary"]

    assert summary["total_received"] == MAX_BATCH_SIZE
    assert summary["accepted_logs"] == MAX_BATCH_SIZE


def test_upload_exceeds_maximum_batch_size():
    logs = [{} for _ in range(MAX_BATCH_SIZE + 1)]

    response = upload_json(logs)

    assert response.status_code == 422

    assert response.json()["detail"]["error_code"] == (
        "BATCH_LIMIT_EXCEEDED"
    )


# ==========================================
# Request Validation Tests
# ==========================================

def test_upload_missing_file():
    response = client.post(ENDPOINT)

    assert response.status_code == 422


def test_upload_incorrect_field_name():
    response = client.post(
        ENDPOINT,
        files={
            "document": (
                "logs.json",
                b"[]",
                "application/json",
            )
        },
    )

    assert response.status_code == 422

def test_upload_wrong_http_method():
    response = client.put(ENDPOINT)

    assert response.status_code == 405