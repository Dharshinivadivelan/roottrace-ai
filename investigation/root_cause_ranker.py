from collections import defaultdict

from investigation.graph_evidence import extract_graph_evidence
from investigation.trace_correlator import correlate_traces


DIRECT_FAILURE_INDICATORS = (
    "connection failed",
    "connection timeout",
    "connection refused",
    "out of memory",
    "disk full",
    "deadlock",
    "crashed",
    "resource exhausted"
)

PERFORMANCE_INDICATORS = (
    "latency exceeds",
    "high latency",
    "slow response",
    "response delayed",
    "performance degradation"
)

GATEWAY_ERROR_INDICATORS = (
    "http 500",
    "http 502",
    "http 503",
    "http 504"
)


def rank_root_causes(logs: list[dict]) -> dict:

    traces = correlate_traces(logs)

    investigations = []

    for trace_id, trace_logs in traces.items():

        error_logs = [
            log for log in trace_logs
            if log["level"] == "ERROR"
        ]

        if not error_logs:
            continue

        suspicious_logs = [
            log for log in trace_logs
            if log["level"] in ("WARNING", "ERROR")
        ]

        service_logs = defaultdict(list)

        for log in suspicious_logs:
            service_logs[log["service"]].append(log)

        earliest_signal_service = suspicious_logs[0]["service"]

        first_error_service = error_logs[0]["service"]

        graph_evidence = extract_graph_evidence(trace_logs)

        candidates = []

        for service, events in service_logs.items():

            score = 0

            reasons = []

            error_count = sum(
                event["level"] == "ERROR"
                for event in events
            )

            warning_count = sum(
                event["level"] == "WARNING"
                for event in events
            )

            if service == earliest_signal_service:

                score += 30

                reasons.append(
                    "Earliest abnormal signal observed (+30)"
                )

            if service == first_error_service:

                score += 25

                reasons.append(
                    "First ERROR reporting service (+25)"
                )

            messages = [
                event["message"].lower()
                for event in events
            ]

            if any(
                indicator in message
                for message in messages
                for indicator in DIRECT_FAILURE_INDICATORS
            ):

                score += 30

                reasons.append(
                    "Direct failure indicator detected (+30)"
                )

            if any(
                indicator in message
                for message in messages
                for indicator in PERFORMANCE_INDICATORS
            ):

                score += 25

                reasons.append(
                    "Performance degradation detected (+25)"
                )

            if error_count:

                error_score = min(error_count, 3) * 10

                score += error_score

                reasons.append(
                    f"ERROR event evidence (+{error_score})"
                )

            if warning_count:

                warning_score = min(warning_count, 2) * 5

                score += warning_score

                reasons.append(
                    f"WARNING event evidence (+{warning_score})"
                )

            service_name = service.lower().replace("-", " ")

            if any(
                service_name in log["message"].lower().replace("-", " ")
                for log in error_logs
                if log["service"] != service
            ):

                score += 20

                reasons.append(
                    "Referenced in another service's error (+20)"
                )

            if any(
                indicator in message
                for message in messages
                for indicator in GATEWAY_ERROR_INDICATORS
            ):

                score -= 20

                reasons.append(
                    "Generic HTTP failure signal (-20)"
                )

            base_score = score

            service_graph_evidence = graph_evidence[service]

            graph_score = service_graph_evidence["graph_score"]

            score += graph_score

            if graph_score > 0:

                reasons.append(
                    f"Reachable subsequent error services "
                    f"(+{graph_score})"
                )

            candidates.append({
                "service": service,
                "score": score,
                "base_score": base_score,
                "graph_score": graph_score,
                "error_count": error_count,
                "warning_count": warning_count,
                "reasons": reasons,
                "evidence": events,
                "graph_evidence": service_graph_evidence
            })

        candidates.sort(
            key=lambda candidate: (
                -candidate["score"],
                candidate["service"]
            )
        )

        for rank, candidate in enumerate(
            candidates, start=1
        ):

            candidate["rank"] = rank

        investigations.append({
            "trace_id": trace_id,
            "total_candidates": len(candidates),
            "top_candidate": candidates[0],
            "ranked_candidates": candidates
        })

    return {
        "ranking_method": "hybrid_evidence_v1",
        "total_traces": len(traces),
        "investigated_trace_count": len(investigations),
        "investigations": investigations
    }