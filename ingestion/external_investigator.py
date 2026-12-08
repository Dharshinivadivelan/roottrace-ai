from time import perf_counter

from ingestion.ingestion_engine import ingest_logs
from investigation.investigation_engine import investigate_incident


def investigate_external_logs(raw_logs: list) -> dict:

    start_time = perf_counter()

    ingestion_result = ingest_logs(raw_logs)

    ingestion_summary = ingestion_result["summary"]

    valid_logs = ingestion_result["valid_logs"]

    rejected_logs = ingestion_result["rejected_logs"]

    investigation_result = None

    if ingestion_summary["total_received"] == 0:

        status = "NO_DATA"

    elif not valid_logs:

        status = "INGESTION_FAILED"

    else:

        investigation_result = investigate_incident(valid_logs)

        if ingestion_summary["rejected_logs"] > 0:

            status = "PARTIAL_SUCCESS"

        else:

            status = "SUCCESS"

    total_processing_time_ms = round(
        (perf_counter() - start_time) * 1000,
        3
    )

    return {
        "source": "external_logs",
        "status": status,
        "total_processing_time_ms": total_processing_time_ms,
        "ingestion": {
            "ingestion_id": ingestion_result["ingestion_id"],
            "ingested_at": ingestion_result["ingested_at"],
            "processing_time_ms": ingestion_result[
                "processing_time_ms"
            ],
            "summary": ingestion_summary,
            "rejected_logs": rejected_logs
        },
        "investigation": investigation_result
    }