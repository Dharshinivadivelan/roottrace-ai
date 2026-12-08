from collections import defaultdict
from datetime import datetime


def correlate_traces(logs: list[dict]) -> dict[str, list[dict]]:

    traces = defaultdict(list)

    for log in logs:

        trace_id = log.get("trace_id")

        if not trace_id:
            continue

        traces[trace_id].append(log)

    for trace_logs in traces.values():

        trace_logs.sort(
            key=lambda log: datetime.fromisoformat(
                log["timestamp"]
            )
        )

    return dict(traces)
