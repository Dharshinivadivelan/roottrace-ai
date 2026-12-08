from datetime import datetime, timezone
from time import perf_counter
from uuid import uuid4

from investigation.trace_analyzer import analyze_traces
from investigation.service_graph import build_service_graph
from investigation.failure_propagation import analyze_failure_propagation
from investigation.root_cause_ranker import rank_root_causes


def investigate_incident(logs: list[dict]) -> dict:

    start_time = perf_counter()

    investigation_id = uuid4().hex

    investigated_at = datetime.now(timezone.utc).isoformat()

    trace_analysis = analyze_traces(logs)

    service_graph = build_service_graph(logs)

    failure_propagation = analyze_failure_propagation(logs)

    root_cause_ranking = rank_root_causes(logs)

    top_candidates = []

    for investigation in root_cause_ranking["investigations"]:

        candidate = investigation["top_candidate"]

        top_candidates.append({
            "trace_id": investigation["trace_id"],
            "service": candidate["service"],
            "score": candidate["score"],
            "base_score": candidate["base_score"],
            "graph_score": candidate["graph_score"],
            "reasons": candidate["reasons"]
        })

    top_candidates.sort(
        key=lambda candidate: (
            -candidate["score"],
            candidate["service"],
            candidate["trace_id"]
        )
    )

    if not logs:

        investigation_status = "NO_DATA"

    elif trace_analysis["total_traces"] == 0:

        investigation_status = "INSUFFICIENT_DATA"

    elif trace_analysis["failed_trace_count"] > 0:

        investigation_status = "FAILURE_DETECTED"

    elif trace_analysis["uncorrelated_logs"] > 0:

        investigation_status = "INCOMPLETE_DATA"

    elif trace_analysis["warning_trace_count"] > 0:

        investigation_status = "WARNING_DETECTED"

    else:

        investigation_status = "HEALTHY"

    summary = {
        "status": investigation_status,
        "total_logs": len(logs),
        "total_traces": trace_analysis["total_traces"],
        "failed_traces": trace_analysis["failed_trace_count"],
        "warning_traces": trace_analysis["warning_trace_count"],
        "healthy_traces": trace_analysis["healthy_trace_count"],
        "uncorrelated_logs": trace_analysis["uncorrelated_logs"],
        "total_services": service_graph["total_nodes"],
        "total_service_connections": service_graph["total_edges"],
        "root_cause_candidates": top_candidates
    }

    processing_time_ms = round(
        (perf_counter() - start_time) * 1000,
        3
    )

    return {
        "investigation_id": investigation_id,
        "investigated_at": investigated_at,
        "engine_version": "0.1.0",
        "processing_time_ms": processing_time_ms,
        "summary": summary,
        "trace_analysis": trace_analysis,
        "service_graph": service_graph,
        "failure_propagation": failure_propagation,
        "root_cause_ranking": root_cause_ranking
    }