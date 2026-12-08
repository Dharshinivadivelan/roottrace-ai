import json
from pathlib import Path

from ingestion.ingestion_engine import MAX_BATCH_SIZE


MAX_FILE_SIZE = 5 * 1024 * 1024

SUPPORTED_EXTENSIONS = {".json"}


class FileValidationError(ValueError):
    def __init__(self, message: str, error_code: str):
        super().__init__(message)
        self.error_code = error_code


def validate_file_extension(filename: str) -> None:
    extension = Path(filename).suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise FileValidationError(
            "Only JSON files are supported",
            "UNSUPPORTED_FILE_FORMAT"
        )


def validate_file_size(content: bytes) -> None:
    if not content:
        raise FileValidationError(
            "Uploaded file is empty",
            "EMPTY_FILE"
        )

    if len(content) > MAX_FILE_SIZE:
        raise FileValidationError(
            "File size cannot exceed 5 MB",
            "FILE_TOO_LARGE"
        )


def parse_json_content(content: bytes):
    try:
        decoded_content = content.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise FileValidationError(
            "File must use UTF-8 encoding",
            "INVALID_ENCODING"
        ) from error

    try:
        return json.loads(decoded_content)

    except json.JSONDecodeError as error:
        raise FileValidationError(
            f"Invalid JSON at line {error.lineno}, "
            f"column {error.colno}",
            "INVALID_JSON"
        ) from error

    except RecursionError as error:
        raise FileValidationError(
            "JSON structure is nested too deeply",
            "INVALID_JSON"
        ) from error


def extract_logs(parsed_data) -> list:
    if isinstance(parsed_data, list):
        logs = parsed_data

    elif isinstance(parsed_data, dict):
        if "logs" not in parsed_data:
            raise FileValidationError(
                "JSON object must contain a 'logs' field",
                "MISSING_LOGS_FIELD"
            )

        if set(parsed_data) != {"logs"}:
            raise FileValidationError(
                "Unexpected fields in JSON object",
                "INVALID_JSON_STRUCTURE"
            )

        logs = parsed_data["logs"]

    else:
        raise FileValidationError(
            "JSON must contain a log array or an object "
            "with a 'logs' field",
            "INVALID_JSON_STRUCTURE"
        )

    if not isinstance(logs, list):
        raise FileValidationError(
            "The logs field must contain an array",
            "INVALID_LOGS_TYPE"
        )

    if len(logs) > MAX_BATCH_SIZE:
        raise FileValidationError(
            f"Log count cannot exceed {MAX_BATCH_SIZE}",
            "BATCH_LIMIT_EXCEEDED"
        )

    return logs


def parse_log_file(filename: str, content: bytes) -> list:
    validate_file_extension(filename)

    validate_file_size(content)

    parsed_data = parse_json_content(content)

    logs = extract_logs(parsed_data)

    return logs