from collections import defaultdict, deque
from datetime import datetime

from investigation.service_graph import build_service_graph


def build_adjacency_list(graph: dict) -> dict:

    adjacency = {
        node: set()
        for node in graph["nodes"]
    }

    for edge in graph["edges"]:

        adjacency[edge["source"]].add(
            edge["target"]
        )

    return adjacency


def find_reachable_services(
    adjacency: dict,
    source: str
) -> list[str]:

    if source not in adjacency:
        return []

    visited = {source}

    queue = deque([source])

    while queue:

        current = queue.popleft()

        for neighbor in adjacency.get(current, set()):

            if neighbor not in visited:

                visited.add(neighbor)

                queue.append(neighbor)

    visited.remove(source)

    return sorted(visited)


def extract_graph_evidence(
    trace_logs: list[dict]
) -> dict:

    graph = build_service_graph(trace_logs)

    adjacency = build_adjacency_list(graph)

    incoming = defaultdict(set)

    for edge in graph["edges"]:

        incoming[edge["target"]].add(
            edge["source"]
        )

    abnormal_logs = [
        log for log in trace_logs
        if log["level"] in ("WARNING", "ERROR")
    ]

    error_logs = [
        log for log in trace_logs
        if log["level"] == "ERROR"
    ]

    candidate_services = sorted({
        log["service"]
        for log in abnormal_logs
    })

    evidence = {}

    for service in candidate_services:

        first_signal_time = min(
            datetime.fromisoformat(log["timestamp"])
            for log in abnormal_logs
            if log["service"] == service
        )

        reachable_services = find_reachable_services(
            adjacency,
            service
        )

        subsequent_error_services = {
            log["service"]
            for log in error_logs
            if log["service"] != service
            and datetime.fromisoformat(
                log["timestamp"]
            ) > first_signal_time
        }

        reachable_error_services = sorted(
            set(reachable_services)
            & subsequent_error_services
        )

        graph_score = min(
            len(reachable_error_services), 3
        ) * 5

        evidence[service] = {
            "in_degree": len(incoming[service]),
            "out_degree": len(
                adjacency.get(service, set())
            ),
            "reachable_services": reachable_services,
            "subsequent_error_services": sorted(
                subsequent_error_services
            ),
            "reachable_error_services": (
                reachable_error_services
            ),
            "reachable_error_count": len(
                reachable_error_services
            ),
            "graph_score": graph_score
        }

    return evidence