import json

import pytest

from ingestion.file_parser import (
    FileValidationError,
    MAX_FILE_SIZE,
    validate_file_extension,
    validate_file_size,
    parse_json_content,
    extract_logs,
    parse_log_file,
)

from ingestion.ingestion_engine import MAX_BATCH_SIZE


def create_valid_log():
    return {
        "timestamp": "2026-12-08T10:00:00Z",
        "trace_id": "test-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed",
    }


# -----------------------------------------
# File Extension Validation
# -----------------------------------------

@pytest.mark.parametrize(
    "filename",
    [
        "logs.json",
        "logs.JSON",
        "logs.Json",
        "application.logs.json",
        "application logs.json",
    ],
)
def test_supported_file_extensions(filename):
    validate_file_extension(filename)


@pytest.mark.parametrize(
    "filename",
    [
        "logs.csv",
        "logs.txt",
        "logs.log",
        "logs.xml",
        "logs.json.exe",
        "logs",
        "",
    ],
)
def test_unsupported_file_extensions(filename):
    with pytest.raises(FileValidationError) as error:
        validate_file_extension(filename)

    assert error.value.error_code == "UNSUPPORTED_FILE_FORMAT"


# -----------------------------------------
# File Size Validation
# -----------------------------------------

def test_valid_file_size():
    validate_file_size(b"[]")


def test_empty_file():
    with pytest.raises(FileValidationError) as error:
        validate_file_size(b"")

    assert error.value.error_code == "EMPTY_FILE"


def test_exact_maximum_file_size():
    content = b"a" * MAX_FILE_SIZE

    validate_file_size(content)


def test_file_size_exceeds_limit():
    content = b"a" * (MAX_FILE_SIZE + 1)

    with pytest.raises(FileValidationError) as error:
        validate_file_size(content)

    assert error.value.error_code == "FILE_TOO_LARGE"


# -----------------------------------------
# JSON Content Parsing
# -----------------------------------------

def test_parse_json_array():
    result = parse_json_content(b'[{"service": "database-service"}]')

    assert result == [{"service": "database-service"}]


def test_parse_json_object():
    result = parse_json_content(b'{"logs": []}')

    assert result == {"logs": []}


def test_parse_utf8_bom():
    content = b"\xef\xbb\xbf" + b"[]"

    assert parse_json_content(content) == []


def test_parse_unicode_content():
    content = json.dumps(
        [{"message": "Database failure – connection lost"}],
        ensure_ascii=False,
    ).encode("utf-8")

    result = parse_json_content(content)

    assert result[0]["message"] == (
        "Database failure – connection lost"
    )


def test_invalid_utf8_encoding():
    with pytest.raises(FileValidationError) as error:
        parse_json_content(b"\xff\xfe\xff")

    assert error.value.error_code == "INVALID_ENCODING"


@pytest.mark.parametrize(
    "content",
    [
        b'{"logs": [}',
        b"not json",
        b"[1, 2,]",
        b'{"logs":',
        b"   ",
    ],
)
def test_malformed_json(content):
    with pytest.raises(FileValidationError) as error:
        parse_json_content(content)

    assert error.value.error_code == "INVALID_JSON"


def test_deeply_nested_json():
    content = b"[" * 10000 + b"]" * 10000

    with pytest.raises(FileValidationError) as error:
        parse_json_content(content)

    assert error.value.error_code == "INVALID_JSON"


# -----------------------------------------
# Log Structure Validation
# -----------------------------------------

def test_extract_direct_log_array():
    logs = [create_valid_log()]

    assert extract_logs(logs) == logs


def test_extract_wrapped_log_array():
    logs = [create_valid_log()]

    assert extract_logs({"logs": logs}) == logs


def test_extract_empty_array():
    assert extract_logs([]) == []


def test_extract_empty_wrapped_array():
    assert extract_logs({"logs": []}) == []


def test_missing_logs_field():
    with pytest.raises(FileValidationError) as error:
        extract_logs({"data": []})

    assert error.value.error_code == "MISSING_LOGS_FIELD"


def test_unexpected_top_level_fields():
    with pytest.raises(FileValidationError) as error:
        extract_logs({
            "logs": [],
            "metadata": "unexpected",
        })

    assert error.value.error_code == "INVALID_JSON_STRUCTURE"


@pytest.mark.parametrize(
    "parsed_data",
    [
        None,
        True,
        False,
        100,
        3.14,
        "invalid data",
    ],
)
def test_invalid_json_structure(parsed_data):
    with pytest.raises(FileValidationError) as error:
        extract_logs(parsed_data)

    assert error.value.error_code == "INVALID_JSON_STRUCTURE"


@pytest.mark.parametrize(
    "logs",
    [
        None,
        {},
        "invalid logs",
        100,
        True,
    ],
)
def test_invalid_logs_field_type(logs):
    with pytest.raises(FileValidationError) as error:
        extract_logs({"logs": logs})

    assert error.value.error_code == "INVALID_LOGS_TYPE"


# -----------------------------------------
# Batch Limit Validation
# -----------------------------------------

def test_exact_maximum_batch_size():
    logs = [{}] * MAX_BATCH_SIZE

    result = extract_logs(logs)

    assert len(result) == MAX_BATCH_SIZE


def test_batch_size_exceeds_limit():
    logs = [{}] * (MAX_BATCH_SIZE + 1)

    with pytest.raises(FileValidationError) as error:
        extract_logs(logs)

    assert error.value.error_code == "BATCH_LIMIT_EXCEEDED"


# -----------------------------------------
# Complete File Parser Integration
# -----------------------------------------

def test_parse_valid_json_file():
    logs = [create_valid_log()]
    content = json.dumps(logs).encode("utf-8")

    result = parse_log_file("application.json", content)

    assert result == logs


def test_parse_wrapped_json_file():
    logs = [create_valid_log()]
    content = json.dumps({"logs": logs}).encode("utf-8")

    result = parse_log_file("application.json", content)

    assert result == logs


def test_parse_multiple_logs():
    logs = [create_valid_log() for _ in range(5)]
    content = json.dumps(logs).encode("utf-8")

    result = parse_log_file("application.json", content)

    assert len(result) == 5


def test_parse_empty_json_array_file():
    result = parse_log_file("empty.json", b"[]")

    assert result == []


def test_parse_empty_wrapped_array_file():
    result = parse_log_file(
        "empty.json",
        b'{"logs": []}',
    )

    assert result == []


def test_parse_mixed_valid_and_invalid_logs():
    logs = [
        create_valid_log(),
        {},
        "invalid log",
        None,
        100,
    ]

    content = json.dumps(logs).encode("utf-8")

    result = parse_log_file("mixed.json", content)

    assert result == logs
    assert len(result) == 5


def test_parse_uppercase_file_extension():
    result = parse_log_file("application.JSON", b"[]")

    assert result == []


def test_parse_file_with_utf8_bom():
    content = b"\xef\xbb\xbf" + b'{"logs": []}'

    result = parse_log_file("application.json", content)

    assert result == []


def test_parse_file_at_exact_size_limit():
    content = b"[]" + b" " * (MAX_FILE_SIZE - 2)

    result = parse_log_file("application.json", content)

    assert result == []


def test_parse_file_at_exact_batch_limit():
    logs = [{}] * MAX_BATCH_SIZE
    content = json.dumps(logs).encode("utf-8")

    result = parse_log_file("application.json", content)

    assert len(result) == MAX_BATCH_SIZE


def test_parse_file_exceeding_batch_limit():
    logs = [{}] * (MAX_BATCH_SIZE + 1)
    content = json.dumps(logs).encode("utf-8")

    with pytest.raises(FileValidationError) as error:
        parse_log_file("application.json", content)

    assert error.value.error_code == "BATCH_LIMIT_EXCEEDED"


def test_parse_unsupported_file():
    with pytest.raises(FileValidationError) as error:
        parse_log_file("application.csv", b"[]")

    assert error.value.error_code == "UNSUPPORTED_FILE_FORMAT"


def test_parse_empty_file():
    with pytest.raises(FileValidationError) as error:
        parse_log_file("application.json", b"")

    assert error.value.error_code == "EMPTY_FILE"


def test_parse_oversized_file():
    content = b"a" * (MAX_FILE_SIZE + 1)

    with pytest.raises(FileValidationError) as error:
        parse_log_file("application.json", content)

    assert error.value.error_code == "FILE_TOO_LARGE"


def test_parse_invalid_json_file():
    with pytest.raises(FileValidationError) as error:
        parse_log_file("application.json", b'{"logs": [}')

    assert error.value.error_code == "INVALID_JSON"


def test_parse_invalid_encoding_file():
    with pytest.raises(FileValidationError) as error:
        parse_log_file("application.json", b"\xff\xfe\xff")

    assert error.value.error_code == "INVALID_ENCODING"


def test_parse_preserves_log_order():
    logs = [
        {"service": "payment-service"},
        {"service": "database-service"},
        {"service": "api-gateway"},
    ]

    content = json.dumps(logs).encode("utf-8")

    result = parse_log_file("application.json", content)

    assert result == logs


# -----------------------------------------
# Custom Exception Validation
# -----------------------------------------

def test_custom_file_validation_error():
    error = FileValidationError(
        "Test validation error",
        "TEST_ERROR",
    )

    assert str(error) == "Test validation error"
    assert error.error_code == "TEST_ERROR"
    assert isinstance(error, ValueError)
    