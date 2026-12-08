from datetime import datetime

from investigation.trace_correlator import correlate_traces


def analyze_failure_propagation(logs: list[dict]) -> dict:

    traces = correlate_traces(logs)

    failed_traces = []

    for trace_id, trace_logs in traces.items():

        error_logs = [
            log for log in trace_logs
            if log["level"] == "ERROR"
        ]

        if not error_logs:
            continue

        first_error = error_logs[0]

        first_error_time = datetime.fromisoformat(
            first_error["timestamp"]
        )

        last_error_time = datetime.fromisoformat(
            error_logs[-1]["timestamp"]
        )

        affected_services = list(dict.fromkeys(
            log["service"] for log in error_logs
        ))

        error_sequence = []

        for log in error_logs:

            timestamp = datetime.fromisoformat(
                log["timestamp"]
            )

            delay_ms = round(
                (timestamp - first_error_time)
                .total_seconds() * 1000,
                2
            )

            error_sequence.append({
                "service": log["service"],
                "timestamp": log["timestamp"],
                "message": log["message"],
                "delay_from_first_error_ms": delay_ms
            })

        propagation_duration_ms = round(
            (last_error_time - first_error_time)
            .total_seconds() * 1000,
            2
        )

        failed_traces.append({
            "trace_id": trace_id,
            "origin_candidate": first_error["service"],
            "first_error": first_error,
            "total_errors": len(error_logs),
            "affected_services": affected_services,
            "affected_service_count": len(affected_services),
            "propagation_duration_ms": propagation_duration_ms,
            "error_sequence": error_sequence
        })

    return {
        "total_traces": len(traces),
        "failed_trace_count": len(failed_traces),
        "failed_traces": failed_traces
    }