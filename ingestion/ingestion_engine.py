from datetime import datetime, timezone
from time import perf_counter
from uuid import uuid4

from pydantic import ValidationError

from ingestion.log_normalizer import normalize_log


MAX_BATCH_SIZE = 10000


def ingest_logs(raw_logs: list) -> dict:

    if not isinstance(raw_logs, list):
        raise TypeError("Log batch must be a list")

    if len(raw_logs) > MAX_BATCH_SIZE:
        raise ValueError(
            f"Batch size cannot exceed {MAX_BATCH_SIZE} logs"
        )

    start_time = perf_counter()

    ingestion_id = uuid4().hex

    ingested_at = datetime.now(timezone.utc).isoformat()

    valid_logs = []
    rejected_logs = []

    for index, raw_log in enumerate(raw_logs):

        try:

            normalized_log = normalize_log(raw_log)

            valid_logs.append(normalized_log)

        except ValidationError as error:

            rejected_logs.append({
                "index": index,
                "error_type": "SCHEMA_VALIDATION_ERROR",
                "errors": error.errors(
                    include_url=False,
                    include_context=False,
                    include_input=False
                )
            })

        except TypeError as error:

            rejected_logs.append({
                "index": index,
                "error_type": "INVALID_LOG_TYPE",
                "message": str(error)
            })

        except ValueError as error:

            rejected_logs.append({
                "index": index,
                "error_type": "NORMALIZATION_ERROR",
                "message": str(error)
            })

    valid_logs.sort(
        key=lambda log: datetime.fromisoformat(
            log["timestamp"]
        )
    )

    total_logs = len(raw_logs)
    accepted_count = len(valid_logs)
    rejected_count = len(rejected_logs)

    uncorrelated_count = sum(
        log["trace_id"] is None
        for log in valid_logs
    )

    acceptance_rate = (
        round((accepted_count / total_logs) * 100, 2)
        if total_logs > 0
        else 0.0
    )

    if total_logs == 0:
        status = "EMPTY_BATCH"

    elif accepted_count == 0:
        status = "REJECTED"

    elif rejected_count > 0:
        status = "PARTIAL_SUCCESS"

    else:
        status = "SUCCESS"

    processing_time_ms = round(
        (perf_counter() - start_time) * 1000,
        3
    )

    return {
        "ingestion_id": ingestion_id,
        "ingested_at": ingested_at,
        "processing_time_ms": processing_time_ms,
        "summary": {
            "status": status,
            "total_received": total_logs,
            "accepted_logs": accepted_count,
            "rejected_logs": rejected_count,
            "correlated_logs": (
                accepted_count - uncorrelated_count
            ),
            "uncorrelated_logs": uncorrelated_count,
            "acceptance_rate": acceptance_rate
        },
        "valid_logs": valid_logs,
        "rejected_logs": rejected_logs
    }