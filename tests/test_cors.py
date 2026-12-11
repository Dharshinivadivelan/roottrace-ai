from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_frontend_origin_allowed():

    response = client.get(
        "/agents/status",
        headers={
            "Origin": "http://localhost:5173"
        },
    )

    assert response.status_code == 200

    assert response.headers[
        "access-control-allow-origin"
    ] == "http://localhost:5173"


def test_local_ip_origin_allowed():

    response = client.get(
        "/agents/status",
        headers={
            "Origin": "http://127.0.0.1:5173"
        },
    )

    assert response.headers[
        "access-control-allow-origin"
    ] == "http://127.0.0.1:5173"


def test_unknown_origin_not_allowed():

    response = client.get(
        "/agents/status",
        headers={
            "Origin": "https://untrusted.example"
        },
    )

    assert "access-control-allow-origin" not in (
        response.headers
    )


def test_allowed_preflight_request():

    response = client.options(
        "/agents/investigate/logs",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200


def test_disallowed_preflight_request():

    response = client.options(
        "/agents/investigate/logs",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 400