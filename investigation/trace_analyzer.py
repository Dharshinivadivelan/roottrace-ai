from investigation.trace_correlator import correlate_traces
from investigation.trace_summarizer import summarize_trace


def analyze_traces(logs: list[dict]) -> dict:

    correlated_traces = correlate_traces(logs)

    summaries = [
        summarize_trace(trace_id, trace_logs)
        for trace_id, trace_logs in correlated_traces.items()
    ]

    failed_traces = [
        trace for trace in summaries
        if trace["status"] == "FAILED"
    ]

    warning_traces = [
        trace for trace in summaries
        if trace["status"] == "WARNING"
    ]

    healthy_traces = [
        trace for trace in summaries
        if trace["status"] == "HEALTHY"
    ]

    correlated_log_count = sum(
        len(group) for group in correlated_traces.values()
    )

    return {
        "total_input_logs": len(logs),
        "correlated_logs": correlated_log_count,
        "uncorrelated_logs": len(logs) - correlated_log_count,
        "total_traces": len(summaries),
        "failed_trace_count": len(failed_traces),
        "warning_trace_count": len(warning_traces),
        "healthy_trace_count": len(healthy_traces),
        "failed_traces": failed_traces,
        "warning_traces": warning_traces,
        "healthy_traces": healthy_traces
    }
