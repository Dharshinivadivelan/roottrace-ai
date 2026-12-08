import json
import pytest

from ingestion.file_parser import (
    parse_log_file,
    FileValidationError,
    MAX_FILE_SIZE,
)

from ingestion.ingestion_engine import MAX_BATCH_SIZE


# -------------------------------------------------
# Fixtures
# -------------------------------------------------

@pytest.fixture
def valid_log():

    return {
        "timestamp": "2026-01-01T10:00:00+00:00",
        "trace_id": "trace-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed",
    }


@pytest.fixture
def valid_logs(valid_log):

    return [valid_log]


def encode_json(data):

    return json.dumps(data).encode("utf-8")


# -------------------------------------------------
# Valid JSON parsing tests
# -------------------------------------------------

def test_valid_json_array(valid_logs):

    result = parse_log_file(
        "logs.json",
        encode_json(valid_logs),
    )

    assert result == valid_logs


def test_wrapped_json(valid_logs):

    result = parse_log_file(
        "logs.json",
        encode_json({"logs": valid_logs}),
    )

    assert result == valid_logs


def test_multiple_logs(valid_log):

    logs = [
        valid_log,
        {
            **valid_log,
            "service": "order-service",
        },
    ]

    result = parse_log_file(
        "logs.json",
        encode_json(logs),
    )

    assert len(result) == 2


def test_uppercase_extension(valid_logs):

    result = parse_log_file(
        "logs.JSON",
        encode_json(valid_logs),
    )

    assert result == valid_logs


def test_mixed_case_extension(valid_logs):

    result = parse_log_file(
        "logs.Json",
        encode_json(valid_logs),
    )

    assert result == valid_logs


def test_empty_json_array():

    result = parse_log_file(
        "logs.json",
        b"[]",
    )

    assert result == []


def test_empty_wrapped_array():

    result = parse_log_file(
        "logs.json",
        b'{"logs": []}',
    )

    assert result == []


def test_json_with_whitespace(valid_logs):

    content = (
        "\n  "
        + json.dumps(valid_logs)
        + "\n  "
    ).encode("utf-8")

    result = parse_log_file(
        "logs.json",
        content,
    )

    assert result == valid_logs


# -------------------------------------------------
# Unsupported file extension tests
# -------------------------------------------------

@pytest.mark.parametrize(
    "filename",
    [
        "logs.txt",
        "logs.csv",
        "logs.xml",
        "logs.pdf",
        "logs.exe",
        "logs",
        "logs.json.exe",
    ],
)
def test_unsupported_file_extension(filename):

    with pytest.raises(FileValidationError):

        parse_log_file(
            filename,
            b"[]",
        )


# -------------------------------------------------
# Invalid JSON tests
# -------------------------------------------------

@pytest.mark.parametrize(
    "content",
    [
        b"{invalid json}",
        b"[",
        b'{"logs":',
        b"not json",
        b'[{"service": "database",}]',
    ],
)
def test_invalid_json(content):

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            content,
        )


# -------------------------------------------------
# Empty file tests
# -------------------------------------------------

def test_empty_file():

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            b"",
        )


def test_whitespace_only_file():

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            b"   \n\t   ",
        )


# -------------------------------------------------
# Invalid JSON structure tests
# -------------------------------------------------

@pytest.mark.parametrize(
    "data",
    [
        None,
        123,
        True,
        "invalid structure",
        {},
        {"events": []},
        {"logs": "invalid"},
        {"logs": None},
        {"logs": {}},
        {"logs": 123},
        {"logs": [], "extra": True},
    ],
)
def test_invalid_json_structure(data):

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            encode_json(data),
        )


# -------------------------------------------------
# Encoding tests
# -------------------------------------------------

def test_utf8_encoding(valid_log):

    valid_log["message"] = "Database failure – café"

    content = json.dumps(
        [valid_log],
        ensure_ascii=False,
    ).encode("utf-8")

    result = parse_log_file(
        "logs.json",
        content,
    )

    assert result[0]["message"] == (
        "Database failure – café"
    )


def test_utf8_bom(valid_logs):

    content = (
        b"\xef\xbb\xbf"
        + encode_json(valid_logs)
    )

    result = parse_log_file(
        "logs.json",
        content,
    )

    assert result == valid_logs


def test_invalid_utf8_encoding():

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            b"\xff\xfe\xfa",
        )


# -------------------------------------------------
# File size validation
# -------------------------------------------------

def test_maximum_file_size_configuration():

    assert MAX_FILE_SIZE == 5 * 1024 * 1024


def test_oversized_file():

    content = b"x" * (MAX_FILE_SIZE + 1)

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            content,
        )


def test_exact_maximum_file_size():

    content = (
        b"[]"
        + b" " * (MAX_FILE_SIZE - 2)
    )

    result = parse_log_file(
        "logs.json",
        content,
    )

    assert result == []


# -------------------------------------------------
# Batch size validation
# -------------------------------------------------

def test_maximum_batch_size():

    logs = [
        {}
        for _ in range(MAX_BATCH_SIZE)
    ]

    result = parse_log_file(
        "logs.json",
        encode_json(logs),
    )

    assert len(result) == MAX_BATCH_SIZE


def test_excessive_batch_size():

    logs = [
        {}
        for _ in range(MAX_BATCH_SIZE + 1)
    ]

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            encode_json(logs),
        )


def test_wrapped_excessive_batch_size():

    logs = [
        {}
        for _ in range(MAX_BATCH_SIZE + 1)
    ]

    with pytest.raises(FileValidationError):

        parse_log_file(
            "logs.json",
            encode_json({"logs": logs}),
        )


# -------------------------------------------------
# Separation of parser and ingestion validation
# -------------------------------------------------

def test_incomplete_log_preserved():

    logs = [
        {
            "service": "database-service",
        }
    ]

    result = parse_log_file(
        "logs.json",
        encode_json(logs),
    )

    assert result == logs


def test_mixed_log_entries_preserved(valid_log):

    logs = [
        valid_log,
        "invalid log",
        None,
        123,
        {},
    ]

    result = parse_log_file(
        "logs.json",
        encode_json(logs),
    )

    assert result == logs


def test_unknown_log_fields_preserved(valid_log):

    valid_log["custom_metadata"] = {
        "environment": "production"
    }

    result = parse_log_file(
        "logs.json",
        encode_json([valid_log]),
    )

    assert result[0]["custom_metadata"] == {
        "environment": "production"
    }


# -------------------------------------------------
# Independent parsing
# -------------------------------------------------

def test_independent_parsing(valid_logs):

    content = encode_json(valid_logs)

    first = parse_log_file(
        "logs.json",
        content,
    )

    first[0]["service"] = "modified-service"

    second = parse_log_file(
        "logs.json",
        content,
    )

    assert second[0]["service"] == (
        "database-service"
    )