from __future__ import annotations

import asyncio
import math
import os
import time

from collections import deque

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Scope, Receive, Send


# Security configuration


def read_positive_integer(
    name: str,
    default: int,
) -> int:

    raw_value = os.getenv(name)

    if raw_value is None:
        return default

    try:
        value = int(raw_value)
    except ValueError as error:
        raise ValueError(
            f"{name} must be a positive integer"
        ) from error

    if value <= 0:
        raise ValueError(
            f"{name} must be greater than zero"
        )

    return value


class APISecurityMiddleware:

    def __init__(
        self,
        app: ASGIApp,
    ):

        self.app = app

        self.enabled = (
            os.getenv(
                "API_SECURITY_ENABLED",
                "false",
            ).strip().lower()
            == "true"
        )

        self.general_limit = read_positive_integer(
            "API_GENERAL_RATE_LIMIT",
            120,
        )

        self.investigation_limit = read_positive_integer(
            "API_INVESTIGATION_RATE_LIMIT",
            10,
        )

        self.max_body_size = read_positive_integer(
            "API_MAX_BODY_BYTES",
            6 * 1024 * 1024,
        )

        self.window_seconds = 60

        self.max_buckets = 10000

        self.requests: dict[
            tuple[str, str],
            deque[float],
        ] = {}

        self.lock = asyncio.Lock()

        self.last_cleanup = 0.0

    # Identify computationally expensive endpoints

    @staticmethod
    def is_investigation_request(
        path: str,
    ) -> bool:

        return (
            path.startswith("/investigate/")
            or path.startswith("/agents/investigate/")
            or path.startswith("/analyze/")
            or path.startswith("/dataset/")
            or path == "/ml/analyze"
        )

    # Rate limiting

    async def check_rate_limit(
        self,
        client_ip: str,
        category: str,
        limit: int,
    ) -> tuple[bool, int]:

        now = time.monotonic()

        cutoff = now - self.window_seconds

        key = (client_ip, category)

        async with self.lock:

            # Remove expired request buckets

            if now - self.last_cleanup >= 60:

                expired_keys = [
                    bucket_key
                    for bucket_key, timestamps
                    in self.requests.items()
                    if not timestamps
                    or timestamps[-1] <= cutoff
                ]

                for bucket_key in expired_keys:

                    self.requests.pop(
                        bucket_key,
                        None,
                    )

                self.last_cleanup = now

            if key not in self.requests:

                if len(self.requests) >= self.max_buckets:

                    return False, self.window_seconds

                self.requests[key] = deque()

            timestamps = self.requests[key]

            while (
                timestamps
                and timestamps[0] <= cutoff
            ):

                timestamps.popleft()

            if len(timestamps) >= limit:

                retry_after = max(
                    1,
                    math.ceil(
                        timestamps[0]
                        + self.window_seconds
                        - now
                    ),
                )

                return False, retry_after

            timestamps.append(now)

            return True, 0

    # Middleware execution

    async def __call__(
        self,
        scope: Scope,
        receive: Receive,
        send: Send,
    ) -> None:

        if scope["type"] != "http":

            await self.app(
                scope,
                receive,
                send,
            )

            return

        async def secure_send(message):

            if message["type"] == "http.response.start":

                headers = list(
                    message.get("headers", [])
                )

                existing_headers = {
                    name.lower()
                    for name, _ in headers
                }

                security_headers = [
                    (
                        b"x-content-type-options",
                        b"nosniff",
                    ),
                    (
                        b"x-frame-options",
                        b"DENY",
                    ),
                    (
                        b"referrer-policy",
                        b"no-referrer",
                    ),
                    (
                        b"cache-control",
                        b"no-store",
                    ),
                ]

                for name, value in security_headers:

                    if name not in existing_headers:

                        headers.append(
                            (name, value)
                        )

                message = {
                    **message,
                    "headers": headers,
                }

            await send(message)

        if not self.enabled:

            await self.app(
                scope,
                receive,
                secure_send,
            )

            return

        method = scope.get(
            "method",
            "",
        ).upper()

        path = scope.get(
            "path",
            "",
        )

        # Allow CORS preflight requests

        if method == "OPTIONS":

            await self.app(
                scope,
                receive,
                secure_send,
            )

            return

        # Use the client address supplied by the ASGI server

        client = scope.get("client")

        client_ip = (
            client[0]
            if client
            else "unknown"
        )

        # General request rate limit

        allowed, retry_after = (
            await self.check_rate_limit(
                client_ip,
                "general",
                self.general_limit,
            )
        )

        if not allowed:

            response = JSONResponse(
                status_code=429,
                content={
                    "detail": {
                        "error_code": "RATE_LIMIT_EXCEEDED",
                        "message": (
                            "Too many API requests. "
                            "Please try again later."
                        ),
                    }
                },
                headers={
                    "Retry-After": str(retry_after),
                },
            )

            await response(
                scope,
                receive,
                secure_send,
            )

            return

        # Additional investigation rate limit

        if self.is_investigation_request(path):

            allowed, retry_after = (
                await self.check_rate_limit(
                    client_ip,
                    "investigation",
                    self.investigation_limit,
                )
            )

            if not allowed:

                response = JSONResponse(
                    status_code=429,
                    content={
                        "detail": {
                            "error_code": (
                                "INVESTIGATION_RATE_LIMIT"
                            ),
                            "message": (
                                "Investigation request limit "
                                "exceeded. Please try again later."
                            ),
                        }
                    },
                    headers={
                        "Retry-After": str(retry_after),
                    },
                )

                await response(
                    scope,
                    receive,
                    secure_send,
                )

                return

        # Check declared request size

        headers = dict(
            scope.get("headers", [])
        )

        content_length = headers.get(
            b"content-length"
        )

        if content_length is not None:

            try:

                declared_size = int(
                    content_length
                )

                if declared_size < 0:

                    raise ValueError

            except ValueError:

                response = JSONResponse(
                    status_code=400,
                    content={
                        "detail": {
                            "error_code": (
                                "INVALID_CONTENT_LENGTH"
                            ),
                            "message": (
                                "Invalid Content-Length header."
                            ),
                        }
                    },
                )

                await response(
                    scope,
                    receive,
                    secure_send,
                )

                return

            if declared_size > self.max_body_size:

                await self.reject_large_body(
                    scope,
                    receive,
                    secure_send,
                )

                return

        # Validate actual body size, including streamed requests

        if method in {
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
        }:

            body_parts: list[bytes] = []

            total_size = 0

            while True:

                message = await receive()

                if message["type"] == "http.disconnect":

                    return

                if message["type"] != "http.request":

                    continue

                body = message.get(
                    "body",
                    b"",
                )

                total_size += len(body)

                if total_size > self.max_body_size:

                    await self.reject_large_body(
                        scope,
                        receive,
                        secure_send,
                    )

                    return

                body_parts.append(body)

                if not message.get(
                    "more_body",
                    False,
                ):

                    break

            complete_body = b"".join(
                body_parts
            )

            body_delivered = False

            async def replay_receive():

                nonlocal body_delivered

                if not body_delivered:

                    body_delivered = True

                    return {
                        "type": "http.request",
                        "body": complete_body,
                        "more_body": False,
                    }

                return await receive()

            await self.app(
                scope,
                replay_receive,
                secure_send,
            )

            return

        await self.app(
            scope,
            receive,
            secure_send,
        )

    # Oversized request response

    async def reject_large_body(
        self,
        scope: Scope,
        receive: Receive,
        send: Send,
    ) -> None:

        response = JSONResponse(
            status_code=413,
            content={
                "detail": {
                    "error_code": "REQUEST_TOO_LARGE",
                    "message": (
                        "Request body exceeds the "
                        "configured maximum size."
                    ),
                    "max_body_bytes": self.max_body_size,
                }
            },
        )

        await response(
            scope,
            receive,
            send,
        )