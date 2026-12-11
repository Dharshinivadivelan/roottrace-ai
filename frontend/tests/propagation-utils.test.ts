import { describe, expect, it } from "vitest"

import {
  identifyFailureSequences,
  highlightFailureEdges,
  getFailureStatistics,
} from "../src/components/graph/propagation-utils"

import {
  transformServiceGraph,
} from "../src/components/graph/graph-utils"

import type {
  ExplorerLog,
} from "../src/components/logs/log-utils"

const graph = transformServiceGraph({
  nodes: ["database", "order", "gateway"],

  edges: [
    { source: "database", target: "order" },
    { source: "order", target: "gateway" },
    { source: "gateway", target: "order" },
  ],
})

const logs: ExplorerLog[] = [
  {
    timestamp: "2026-01-01T10:00:01Z",
    service: "database",
    level: "ERROR",
    message: "Connection failed",
    trace_id: "trace-001",
  },
  {
    timestamp: "2026-01-01T10:00:02Z",
    service: "order",
    level: "ERROR",
    message: "Order failed",
    trace_id: "trace-001",
  },
  {
    timestamp: "2026-01-01T10:00:03Z",
    service: "gateway",
    level: "ERROR",
    message: "Service unavailable",
    trace_id: "trace-001",
  },
]

describe("Failure sequence identification", () => {
  it("identifies failed traces", () => {
    expect(
      identifyFailureSequences(graph, logs),
    ).toHaveLength(1)
  })

  it("identifies the first observed error service", () => {
    expect(
      identifyFailureSequences(graph, logs)[0]
        .firstErrorService,
    ).toBe("database")
  })

  it("preserves chronological error order", () => {
    expect(
      identifyFailureSequences(
        graph,
        [...logs].reverse(),
      )[0].observedServices,
    ).toEqual(["database", "order", "gateway"])
  })

  it("matches existing directed connections", () => {
    expect(
      identifyFailureSequences(graph, logs)[0]
        .edgeIds,
    ).toHaveLength(2)
  })

  it("handles empty logs", () => {
    expect(
      identifyFailureSequences(graph, []),
    ).toEqual([])
  })

  it("ignores INFO-only traces", () => {
    const healthyLogs = logs.map((log) => ({
      ...log,
      level: "INFO",
    }))

    expect(
      identifyFailureSequences(graph, healthyLogs),
    ).toEqual([])
  })

  it("ignores uncorrelated logs", () => {
    const uncorrelated = logs.map((log) => ({
      ...log,
      trace_id: null,
    }))

    expect(
      identifyFailureSequences(graph, uncorrelated),
    ).toEqual([])
  })

  it("does not invent graph connections", () => {
    const sequences = identifyFailureSequences(
      { nodes: graph.nodes, edges: [] },
      logs,
    )

    expect(sequences[0].edgeIds).toEqual([])
  })

  it("keeps different traces separate", () => {
    const separateLogs = logs.map((log, index) => ({
      ...log,
      trace_id: `trace-${index}`,
    }))

    expect(
      identifyFailureSequences(graph, separateLogs),
    ).toHaveLength(3)
  })
})

describe("Failure edge highlighting", () => {
  const sequences = identifyFailureSequences(
    graph,
    logs,
  )

  it("highlights matching edges", () => {
    const edges = highlightFailureEdges(
      graph.edges,
      sequences,
      true,
    )

    expect(
      edges.filter((edge) => edge.animated),
    ).toHaveLength(2)
  })

  it("preserves normal connections", () => {
    const edges = highlightFailureEdges(
      graph.edges,
      sequences,
      true,
    )

    expect(edges[2].animated).toBeUndefined()
  })

  it("supports disabling highlights", () => {
    expect(
      highlightFailureEdges(
        graph.edges,
        sequences,
        false,
      ),
    ).toEqual(graph.edges)
  })

  it("does not mutate original edges", () => {
    highlightFailureEdges(
      graph.edges,
      sequences,
      true,
    )

    expect(graph.edges[0]).not.toHaveProperty(
      "animated",
    )
  })
})

describe("Failure statistics", () => {
  it("calculates observed failure statistics", () => {
    const sequences = identifyFailureSequences(
      graph,
      logs,
    )

    expect(
      getFailureStatistics(sequences),
    ).toEqual({
      failedTraces: 1,
      firstErrorServices: ["database"],
      observedErrorServices: [
        "database",
        "order",
        "gateway",
      ],
      highlightedConnections: 2,
    })
  })

  it("handles empty failure sequences", () => {
    expect(getFailureStatistics([])).toEqual({
      failedTraces: 0,
      firstErrorServices: [],
      observedErrorServices: [],
      highlightedConnections: 0,
    })
  })
})