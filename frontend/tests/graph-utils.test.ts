import { describe, expect, it } from "vitest"

import {
  transformServiceGraph,
  getServiceStatus,
  getGraphStatistics,
  getServiceConnections,
} from "../src/components/graph/graph-utils"

import {
  createGraphLayout,
} from "../src/components/graph/graph-layout"

import type {
  ExplorerLog,
} from "../src/components/logs/log-utils"

const graph = {
  nodes: [
    "api-gateway",
    "order-service",
    "database-service",
  ],

  edges: [
    {
      source: "api-gateway",
      target: "order-service",
      weight: 1,
    },
    {
      source: "order-service",
      target: "database-service",
      weight: 1,
    },
  ],
}

const logs: ExplorerLog[] = [
  {
    timestamp: "2026-01-01T10:00:00Z",
    service: "api-gateway",
    level: "INFO",
    message: "Request received",
  },
  {
    timestamp: "2026-01-01T10:00:01Z",
    service: "order-service",
    level: "WARNING",
    message: "Slow response",
  },
  {
    timestamp: "2026-01-01T10:00:02Z",
    service: "database-service",
    level: "ERROR",
    message: "Connection failed",
  },
]

const candidates = [
  {
    service: "database-service",
    score: 105,
  },
]

describe("Service graph transformation", () => {
  it("creates service nodes", () => {
    expect(
      transformServiceGraph(graph).nodes,
    ).toHaveLength(3)
  })

  it("creates directed connections", () => {
    expect(
      transformServiceGraph(graph).edges,
    ).toHaveLength(2)
  })

  it("handles missing graph data", () => {
    expect(
      transformServiceGraph(null),
    ).toEqual({
      nodes: [],
      edges: [],
    })
  })

  it("supports object-based nodes", () => {
    const result = transformServiceGraph({
      nodes: [
        { id: "service-a" },
        { service: "service-b" },
      ],
    })

    expect(result.nodes).toHaveLength(2)
  })

  it("removes duplicate nodes", () => {
    const result = transformServiceGraph({
      nodes: ["service-a", "service-a"],
    })

    expect(result.nodes).toHaveLength(1)
  })

  it("removes duplicate directed edges", () => {
    const result = transformServiceGraph({
      nodes: graph.nodes,
      edges: [
        graph.edges[0],
        graph.edges[0],
      ],
    })

    expect(result.edges).toHaveLength(1)
  })

  it("preserves reverse connections", () => {
    const result = transformServiceGraph({
      edges: [
        { source: "a", target: "b" },
        { source: "b", target: "a" },
      ],
    })

    expect(result.edges).toHaveLength(2)
  })

  it("ignores invalid edges", () => {
    const result = transformServiceGraph({
      edges: [
        null,
        {},
        { source: "service-a" },
      ],
    })

    expect(result.edges).toHaveLength(0)
  })

  it("preserves connection weights", () => {
    const result = transformServiceGraph(graph)

    expect(result.edges[0].weight).toBe(1)
  })

  it("does not invent missing weights", () => {
    const result = transformServiceGraph({
      edges: [
        { source: "a", target: "b" },
      ],
    })

    expect(result.edges[0].weight).toBeNull()
  })

  it("identifies root cause candidates", () => {
    const result = transformServiceGraph(
      graph,
      logs,
      candidates,
    )

    const database = result.nodes.find(
      (node) => node.id === "database-service",
    )

    expect(database?.isRootCauseCandidate).toBe(true)
    expect(database?.rootCauseScore).toBe(105)
  })

  it("preserves unknown root cause scores", () => {
    const result = transformServiceGraph(graph)

    expect(
      result.nodes[0].rootCauseScore,
    ).toBeNull()
  })
})

describe("Service status", () => {
  it("identifies error services", () => {
    expect(getServiceStatus(logs)).toBe("ERROR")
  })

  it("identifies warning services", () => {
    expect(
      getServiceStatus([logs[1]]),
    ).toBe("WARNING")
  })

  it("identifies INFO-only services", () => {
    expect(
      getServiceStatus([logs[0]]),
    ).toBe("HEALTHY")
  })

  it("handles missing logs", () => {
    expect(getServiceStatus([])).toBe("UNKNOWN")
  })

  it("prioritizes errors over warnings", () => {
    expect(
      getServiceStatus([logs[1], logs[2]]),
    ).toBe("ERROR")
  })
})

describe("Graph statistics", () => {
  it("calculates service statistics", () => {
    const result = transformServiceGraph(
      graph,
      logs,
      candidates,
    )

    expect(getGraphStatistics(result)).toEqual({
      totalServices: 3,
      totalConnections: 2,
      errorServices: 1,
      warningServices: 1,
      healthyServices: 1,
      unknownServices: 0,
      rootCauseCandidates: 1,
    })
  })

  it("identifies incoming connections", () => {
    const result = transformServiceGraph(graph)

    expect(
      getServiceConnections(
        result,
        "order-service",
      ).incoming,
    ).toHaveLength(1)
  })

  it("identifies outgoing connections", () => {
    const result = transformServiceGraph(graph)

    expect(
      getServiceConnections(
        result,
        "order-service",
      ).outgoing,
    ).toHaveLength(1)
  })
})

describe("Automatic graph layout", () => {
  it("preserves all nodes and edges", () => {
    const result = createGraphLayout(
      transformServiceGraph(graph),
    )

    expect(result.nodes).toHaveLength(3)
    expect(result.edges).toHaveLength(2)
  })

  it("generates finite node positions", () => {
    const result = createGraphLayout(
      transformServiceGraph(graph),
    )

    for (const node of result.nodes) {
      expect(
        Number.isFinite(node.position.x),
      ).toBe(true)

      expect(
        Number.isFinite(node.position.y),
      ).toBe(true)
    }
  })

  it("supports horizontal layout", () => {
    const result = createGraphLayout(
      transformServiceGraph(graph),
      "LR",
    )

    expect(
      result.nodes[0].position.x,
    ).toBeLessThan(
      result.nodes[1].position.x,
    )
  })

  it("supports vertical layout", () => {
    const result = createGraphLayout(
      transformServiceGraph(graph),
      "TB",
    )

    expect(
      result.nodes[0].position.y,
    ).toBeLessThan(
      result.nodes[1].position.y,
    )
  })

  it("handles empty graphs", () => {
    expect(
      createGraphLayout({
        nodes: [],
        edges: [],
      }),
    ).toEqual({
      nodes: [],
      edges: [],
    })
  })

  it("handles cyclic connections", () => {
    const result = createGraphLayout(
      transformServiceGraph({
        edges: [
          { source: "a", target: "b" },
          { source: "b", target: "a" },
        ],
      }),
    )

    expect(result.nodes).toHaveLength(2)
    expect(result.edges).toHaveLength(2)
  })
})