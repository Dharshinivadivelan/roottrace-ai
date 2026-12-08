from collections import defaultdict

from investigation.trace_correlator import correlate_traces


def build_service_graph(logs: list[dict]) -> dict:

    traces = correlate_traces(logs)

    nodes = set()

    edge_counts = defaultdict(int)

    for trace_logs in traces.values():

        services = [
            log["service"] for log in trace_logs
        ]

        nodes.update(services)

        for source, target in zip(
            services, services[1:]
        ):

            if source == target:
                continue

            edge_counts[(source, target)] += 1

    edges = [
        {
            "source": source,
            "target": target,
            "weight": weight
        }
        for (source, target), weight
        in sorted(edge_counts.items())
    ]

    return {
        "total_nodes": len(nodes),
        "total_edges": len(edges),
        "nodes": sorted(nodes),
        "edges": edges
    }