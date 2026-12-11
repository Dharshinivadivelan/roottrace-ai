import pytest

from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from fastapi.middleware.cors import CORSMiddleware

from security.api_security import (
    APISecurityMiddleware,
    read_positive_integer,
)


@pytest.fixture
def create_client(monkeypatch):

    def factory(
        enabled=True,
        general_limit=5,
        investigation_limit=2,
        max_body_size=1024,
    ):

        monkeypatch.setenv(
            "API_SECURITY_ENABLED",
            str(enabled).lower(),
        )

        monkeypatch.setenv(
            "API_GENERAL_RATE_LIMIT",
            str(general_limit),
        )

        monkeypatch.setenv(
            "API_INVESTIGATION_RATE_LIMIT",
            str(investigation_limit),
        )

        monkeypatch.setenv(
            "API_MAX_BODY_BYTES",
            str(max_body_size),
        )

        app = FastAPI()

        app.add_middleware(
            APISecurityMiddleware
        )

        app.add_middleware(
            CORSMiddleware,
            allow_origins=[
                "http://localhost:5173"
            ],
            allow_credentials=False,
            allow_methods=[
                "GET",
                "POST",
                "OPTIONS",
            ],
            allow_headers=[
                "Content-Type",
                "Accept",
            ],
            expose_headers=["Retry-After"],
        )

        @app.get("/")
        def home():

            return {"status": "running"}

        @app.get("/agents/investigate/test")
        def investigate():

            return {"status": "success"}

        @app.post("/echo")
        async def echo(request: Request):

            body = await request.body()

            return {"size": len(body)}

        return TestClient(app)

    return factory


# Configuration tests


def test_default_integer(monkeypatch):

    monkeypatch.delenv(
        "TEST_SECURITY_VALUE",
        raising=False,
    )

    assert read_positive_integer(
        "TEST_SECURITY_VALUE",
        100,
    ) == 100


def test_valid_integer(monkeypatch):

    monkeypatch.setenv(
        "TEST_SECURITY_VALUE",
        "50",
    )

    assert read_positive_integer(
        "TEST_SECURITY_VALUE",
        100,
    ) == 50


@pytest.mark.parametrize(
    "value",
    ["0", "-1", "invalid", "1.5", ""],
)
def test_invalid_integer(monkeypatch, value):

    monkeypatch.setenv(
        "TEST_SECURITY_VALUE",
        value,
    )

    with pytest.raises(ValueError):

        read_positive_integer(
            "TEST_SECURITY_VALUE",
            100,
        )


# Basic request tests


def test_normal_request(create_client):

    client = create_client()

    response = client.get("/")

    assert response.status_code == 200

    assert response.json() == {
        "status": "running"
    }


def test_security_disabled(create_client):

    client = create_client(
        enabled=False,
        general_limit=1,
    )

    for _ in range(10):

        response = client.get("/")

        assert response.status_code == 200


# Security header tests


@pytest.mark.parametrize(
    "header, expected",
    [
        ("X-Content-Type-Options", "nosniff"),
        ("X-Frame-Options", "DENY"),
        ("Referrer-Policy", "no-referrer"),
        ("Cache-Control", "no-store"),
    ],
)
def test_security_headers(
    create_client,
    header,
    expected,
):

    client = create_client()

    response = client.get("/")

    assert response.headers[header] == expected


def test_headers_when_security_disabled(
    create_client,
):

    client = create_client(enabled=False)

    response = client.get("/")

    assert response.headers[
        "X-Content-Type-Options"
    ] == "nosniff"


# Rate limiting tests


def test_general_rate_limit(create_client):

    client = create_client(
        general_limit=3
    )

    for _ in range(3):

        assert client.get(
            "/"
        ).status_code == 200

    response = client.get("/")

    assert response.status_code == 429

    assert response.json()["detail"][
        "error_code"
    ] == "RATE_LIMIT_EXCEEDED"


def test_retry_after_header(create_client):

    client = create_client(
        general_limit=1
    )

    client.get("/")

    response = client.get("/")

    assert response.status_code == 429

    assert int(
        response.headers["Retry-After"]
    ) > 0


def test_investigation_rate_limit(
    create_client,
):

    client = create_client(
        general_limit=20,
        investigation_limit=2,
    )

    path = "/agents/investigate/test"

    assert client.get(path).status_code == 200

    assert client.get(path).status_code == 200

    response = client.get(path)

    assert response.status_code == 429

    assert response.json()["detail"][
        "error_code"
    ] == "INVESTIGATION_RATE_LIMIT"


def test_general_endpoint_remains_available(
    create_client,
):

    client = create_client(
        general_limit=20,
        investigation_limit=1,
    )

    path = "/agents/investigate/test"

    assert client.get(path).status_code == 200

    assert client.get(path).status_code == 429

    assert client.get("/").status_code == 200


# Endpoint classification tests


@pytest.mark.parametrize(
    "path",
    [
        "/investigate/database_failure",
        "/investigate/logs",
        "/investigate/file",
        "/agents/investigate/database_failure",
        "/agents/investigate/logs",
        "/agents/investigate/file",
        "/analyze/database_failure",
        "/dataset/database_failure",
        "/ml/analyze",
    ],
)
def test_investigation_endpoint_classification(
    path,
):

    assert (
        APISecurityMiddleware
        .is_investigation_request(path)
    )


@pytest.mark.parametrize(
    "path",
    [
        "/",
        "/scenarios",
        "/agents/status",
        "/ml/model",
        "/docs",
    ],
)
def test_general_endpoint_classification(path):

    assert not (
        APISecurityMiddleware
        .is_investigation_request(path)
    )


# Request body protection tests


def test_small_request_body(create_client):

    client = create_client(
        max_body_size=100
    )

    response = client.post(
        "/echo",
        content=b"hello",
    )

    assert response.status_code == 200

    assert response.json()["size"] == 5


def test_exact_body_limit(create_client):

    client = create_client(
        max_body_size=100
    )

    response = client.post(
        "/echo",
        content=b"x" * 100,
    )

    assert response.status_code == 200

    assert response.json()["size"] == 100


def test_oversized_request_body(create_client):

    client = create_client(
        max_body_size=100
    )

    response = client.post(
        "/echo",
        content=b"x" * 101,
    )

    assert response.status_code == 413

    assert response.json()["detail"][
        "error_code"
    ] == "REQUEST_TOO_LARGE"


def test_empty_request_body(create_client):

    client = create_client()

    response = client.post(
        "/echo",
        content=b"",
    )

    assert response.status_code == 200

    assert response.json()["size"] == 0


def test_body_limit_disabled(create_client):

    client = create_client(
        enabled=False,
        max_body_size=10,
    )

    response = client.post(
        "/echo",
        content=b"x" * 100,
    )

    assert response.status_code == 200


def test_streamed_oversized_body(create_client):

    client = create_client(
        max_body_size=100
    )

    def generate_body():

        yield b"x" * 60

        yield b"y" * 60

    response = client.post(
        "/echo",
        content=generate_body(),
    )

    assert response.status_code == 413


def test_streamed_valid_body(create_client):

    client = create_client(
        max_body_size=100
    )

    def generate_body():

        yield b"x" * 30

        yield b"y" * 30

    response = client.post(
        "/echo",
        content=generate_body(),
    )

    assert response.status_code == 200

    assert response.json()["size"] == 60


# Invalid Content-Length tests


@pytest.mark.parametrize(
    "value",
    ["invalid", "-10"],
)
def test_invalid_content_length(
    create_client,
    value,
):

    client = create_client()

    response = client.post(
        "/echo",
        content=b"hello",
        headers={
            "Content-Length": value
        },
    )

    assert response.status_code == 400

    assert response.json()["detail"][
        "error_code"
    ] == "INVALID_CONTENT_LENGTH"


# CORS compatibility tests


def test_allowed_origin(create_client):

    client = create_client()

    response = client.get(
        "/",
        headers={
            "Origin": "http://localhost:5173"
        },
    )

    assert response.headers[
        "Access-Control-Allow-Origin"
    ] == "http://localhost:5173"


def test_disallowed_origin(create_client):

    client = create_client()

    response = client.get(
        "/",
        headers={
            "Origin": "https://untrusted.example"
        },
    )

    assert (
        "Access-Control-Allow-Origin"
        not in response.headers
    )


def test_cors_preflight(create_client):

    client = create_client()

    response = client.options(
        "/echo",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers":
                "Content-Type",
        },
    )

    assert response.status_code == 200


def test_cors_on_rate_limit_response(
    create_client,
):

    client = create_client(
        general_limit=1
    )

    headers = {
        "Origin": "http://localhost:5173"
    }

    client.get("/", headers=headers)

    response = client.get(
        "/",
        headers=headers,
    )

    assert response.status_code == 429

    assert response.headers[
        "Access-Control-Allow-Origin"
    ] == "http://localhost:5173"


def test_cors_on_oversized_response(
    create_client,
):

    client = create_client(
        max_body_size=10
    )

    response = client.post(
        "/echo",
        content=b"x" * 20,
        headers={
            "Origin": "http://localhost:5173"
        },
    )

    assert response.status_code == 413

    assert response.headers[
        "Access-Control-Allow-Origin"
    ] == "http://localhost:5173"


def test_preflight_does_not_consume_limit(
    create_client,
):

    client = create_client(
        general_limit=1
    )

    for _ in range(5):

        response = client.options(
            "/echo",
            headers={
                "Origin":
                    "http://localhost:5173",
                "Access-Control-Request-Method":
                    "POST",
            },
        )

        assert response.status_code == 200

    assert client.get("/").status_code == 200