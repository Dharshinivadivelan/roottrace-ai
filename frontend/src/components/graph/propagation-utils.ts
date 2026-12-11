import type { Edge } from "@xyflow/react"

import type {
  ExplorerLog,
} from "@/components/logs/log-utils"

import type {
  ServiceGraphData,
} from "./graph-utils"

export interface FailureSequence {
  traceId: string
  firstErrorService: string
  observedServices: string[]
  edgeIds: string[]
}

export function identifyFailureSequences(
  graph: ServiceGraphData,
  logs: ExplorerLog[],
): FailureSequence[] {
  const traces = new Map<string, ExplorerLog[]>()

  for (const log of logs) {
    if (!log.trace_id) {
      continue
    }

    const traceLogs = traces.get(log.trace_id) ?? []

    traceLogs.push(log)

    traces.set(log.trace_id, traceLogs)
  }

  const sequences: FailureSequence[] = []

  for (const [traceId, traceLogs] of traces) {
    const errors = traceLogs
      .filter((log) => log.level === "ERROR")
      .sort(
        (first, second) =>
          Date.parse(first.timestamp) -
          Date.parse(second.timestamp),
      )

    if (errors.length === 0) {
      continue
    }

    const services: string[] = []

    const edgeIds = new Set<string>()

    for (const error of errors) {
      if (services.at(-1) !== error.service) {
        services.push(error.service)
      }
    }

    for (let index = 0; index < services.length - 1; index++) {
      const source = services[index]
      const target = services[index + 1]

      const matchingEdge = graph.edges.find(
        (edge) =>
          edge.source === source &&
          edge.target === target,
      )

      if (matchingEdge) {
        edgeIds.add(matchingEdge.id)
      }
    }

    sequences.push({
      traceId,
      firstErrorService: errors[0].service,
      observedServices: services,
      edgeIds: [...edgeIds],
    })
  }

  return sequences
}

export function highlightFailureEdges(
  edges: Edge[],
  sequences: FailureSequence[],
  enabled: boolean,
): Edge[] {
  if (!enabled) {
    return edges
  }

  const highlightedIds = new Set(
    sequences.flatMap(
      (sequence) => sequence.edgeIds,
    ),
  )

  return edges.map((edge) => {
    if (!highlightedIds.has(edge.id)) {
      return edge
    }

    return {
      ...edge,

      animated: true,

      style: {
        ...edge.style,
        stroke: "#ef4444",
        strokeWidth: 3,
      },

      markerEnd: {
        type: "arrowclosed",
        color: "#ef4444",
        width: 22,
        height: 22,
      },

      labelStyle: {
        ...edge.labelStyle,
        fill: "#fca5a5",
      },
    }
  })
}

export function getFailureStatistics(
  sequences: FailureSequence[],
) {
  return {
    failedTraces: sequences.length,

    firstErrorServices: [
      ...new Set(
        sequences.map(
          (sequence) => sequence.firstErrorService,
        ),
      ),
    ],

    observedErrorServices: [
      ...new Set(
        sequences.flatMap(
          (sequence) => sequence.observedServices,
        ),
      ),
    ],

    highlightedConnections: new Set(
      sequences.flatMap(
        (sequence) => sequence.edgeIds,
      ),
    ).size,
  }
}   