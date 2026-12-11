import { describe, expect, it } from "vitest"

import {
  transformRootCauseCandidates,
  extractRootCauseCandidates,
  getPrimaryCandidate,
  getRootCauseStatistics,
  getCandidateTraceIds,
  filterCandidatesByTrace,
  filterCandidatesByService,
  getScoreBarWidth,
  getMaximumAbsoluteScore,
  getScoreBreakdown,
} from "./rca-utils"

const sampleCandidates = [
  {
    trace_id: "trace-001",
    service: "database-service",
    score: 105,
    base_score: 95,
    graph_score: 10,
    reasons: [
      "Earliest abnormal signal",
      "First observed error",
      "Direct failure indicator",
    ],
  },
  {
    trace_id: "trace-002",
    service: "order-service",
    score: 15,
    base_score: 10,
    graph_score: 5,
    reasons: ["Observed error"],
  },
  {
    trace_id: "trace-003",
    service: "api-gateway",
    score: -10,
    base_score: -10,
    graph_score: 0,
    reasons: ["Generic HTTP error"],
  },
]

describe("Root Cause Data Transformation", () => {
  it("transforms valid candidates", () => {
    const result =
      transformRootCauseCandidates(sampleCandidates)

    expect(result).toHaveLength(3)
    expect(result[0].service).toBe("database-service")
    expect(result[0].traceId).toBe("trace-001")
    expect(result[0].score).toBe(105)
  })

  it("sorts candidates by descending score", () => {
    const result = transformRootCauseCandidates(
      [...sampleCandidates].reverse(),
    )

    expect(result.map((item) => item.score)).toEqual([
      105,
      15,
      -10,
    ])
  })

  it("handles null input", () => {
    expect(
      transformRootCauseCandidates(null),
    ).toEqual([])
  })

  it("handles invalid non-array input", () => {
    expect(
      transformRootCauseCandidates({}),
    ).toEqual([])
  })

  it("handles empty arrays", () => {
    expect(
      transformRootCauseCandidates([]),
    ).toEqual([])
  })

  it("ignores invalid candidate objects", () => {
    expect(
      transformRootCauseCandidates([
        null,
        "invalid",
        123,
        [],
      ]),
    ).toEqual([])
  })

  it("rejects candidates without service names", () => {
    const result = transformRootCauseCandidates([
      {
        trace_id: "trace-001",
        score: 100,
      },
    ])

    expect(result).toEqual([])
  })

  it("rejects empty service names", () => {
    const result = transformRootCauseCandidates([
      {
        trace_id: "trace-001",
        service: " ",
        score: 100,
      },
    ])

    expect(result).toEqual([])
  })

  it("rejects missing trace IDs", () => {
    const result = transformRootCauseCandidates([
      {
        service: "database-service",
        score: 100,
      },
    ])

    expect(result).toEqual([])
  })

  it("rejects invalid numeric scores", () => {
    const result = transformRootCauseCandidates([
      {
        ...sampleCandidates[0],
        score: "105",
      },
      {
        ...sampleCandidates[0],
        score: Infinity,
      },
      {
        ...sampleCandidates[0],
        score: NaN,
      },
    ])

    expect(result).toEqual([])
  })

  it("preserves negative scores", () => {
    const result = transformRootCauseCandidates([
      sampleCandidates[2],
    ])

    expect(result[0].score).toBe(-10)
  })

  it("preserves zero scores", () => {
    const result = transformRootCauseCandidates([
      {
        ...sampleCandidates[0],
        score: 0,
      },
    ])

    expect(result[0].score).toBe(0)
  })

  it("handles missing score breakdown fields", () => {
    const result = transformRootCauseCandidates([
      {
        trace_id: "trace-001",
        service: "database-service",
        score: 105,
      },
    ])

    expect(result[0].baseScore).toBeNull()
    expect(result[0].graphScore).toBeNull()
    expect(result[0].reasons).toEqual([])
  })

  it("removes invalid and duplicate reasons", () => {
    const result = transformRootCauseCandidates([
      {
        ...sampleCandidates[0],
        reasons: [
          "First error",
          "First error",
          " First error ",
          "",
          null,
          123,
        ],
      },
    ])

    expect(result[0].reasons).toEqual([
      "First error",
    ])
  })

  it("deduplicates candidates using trace and service", () => {
    const result = transformRootCauseCandidates([
      sampleCandidates[0],
      {
        ...sampleCandidates[0],
        score: 120,
      },
    ])

    expect(result).toHaveLength(1)
    expect(result[0].score).toBe(120)
  })

  it("preserves the same service across different traces", () => {
    const result = transformRootCauseCandidates([
      sampleCandidates[0],
      {
        ...sampleCandidates[0],
        trace_id: "trace-004",
      },
    ])

    expect(result).toHaveLength(2)
  })
})

describe("Root Cause Data Extraction", () => {
  it("extracts candidates from investigation summary", () => {
    const result = extractRootCauseCandidates({
      summary: {
        root_cause_candidates: sampleCandidates,
      },
    })

    expect(result).toHaveLength(3)
  })

  it("handles missing investigation summary", () => {
    expect(
      extractRootCauseCandidates({}),
    ).toEqual([])
  })

  it("handles missing candidate data", () => {
    expect(
      extractRootCauseCandidates({
        summary: {},
      }),
    ).toEqual([])
  })

  it("handles invalid investigation data", () => {
    expect(
      extractRootCauseCandidates(null),
    ).toEqual([])
  })
})

describe("Root Cause Statistics", () => {
  const candidates =
    transformRootCauseCandidates(sampleCandidates)

  it("identifies the highest-ranked candidate", () => {
    expect(
      getPrimaryCandidate(candidates)?.service,
    ).toBe("database-service")
  })

  it("identifies primary candidate from unsorted data", () => {
    expect(
      getPrimaryCandidate(
        [...candidates].reverse(),
      )?.score,
    ).toBe(105)
  })

  it("returns null for an empty candidate list", () => {
    expect(getPrimaryCandidate([])).toBeNull()
  })

  it("calculates dashboard statistics", () => {
    const statistics =
      getRootCauseStatistics(candidates)

    expect(statistics.totalCandidates).toBe(3)
    expect(statistics.uniqueServices).toBe(3)
    expect(statistics.analyzedTraces).toBe(3)
    expect(statistics.highestScore).toBe(105)
  })

  it("handles empty dashboard statistics", () => {
    const statistics =
      getRootCauseStatistics([])

    expect(statistics.totalCandidates).toBe(0)
    expect(statistics.uniqueServices).toBe(0)
    expect(statistics.analyzedTraces).toBe(0)
    expect(statistics.highestScore).toBeNull()
    expect(statistics.primaryCandidate).toBeNull()
  })

  it("counts unique services correctly", () => {
    const result = transformRootCauseCandidates([
      sampleCandidates[0],
      {
        ...sampleCandidates[0],
        trace_id: "trace-004",
      },
    ])

    const statistics =
      getRootCauseStatistics(result)

    expect(statistics.totalCandidates).toBe(2)
    expect(statistics.uniqueServices).toBe(1)
    expect(statistics.analyzedTraces).toBe(2)
  })
})

describe("Root Cause Filtering", () => {
  const candidates =
    transformRootCauseCandidates(sampleCandidates)

  it("returns sorted unique trace IDs", () => {
    expect(
      getCandidateTraceIds(candidates),
    ).toEqual([
      "trace-001",
      "trace-002",
      "trace-003",
    ])
  })

  it("filters candidates by trace ID", () => {
    const result = filterCandidatesByTrace(
      candidates,
      "trace-002",
    )

    expect(result).toHaveLength(1)
    expect(result[0].service).toBe("order-service")
  })

  it("returns no candidates for unknown traces", () => {
    expect(
      filterCandidatesByTrace(
        candidates,
        "unknown-trace",
      ),
    ).toEqual([])
  })

  it("filters candidates by service name", () => {
    const result = filterCandidatesByService(
      candidates,
      "database",
    )

    expect(result).toHaveLength(1)
    expect(result[0].service).toBe("database-service")
  })

  it("supports case-insensitive service search", () => {
    const result = filterCandidatesByService(
      candidates,
      "DATABASE",
    )

    expect(result).toHaveLength(1)
  })

  it("ignores whitespace around search terms", () => {
    const result = filterCandidatesByService(
      candidates,
      "  order  ",
    )

    expect(result).toHaveLength(1)
  })

  it("returns all candidates for empty search", () => {
    expect(
      filterCandidatesByService(candidates, ""),
    ).toEqual(candidates)
  })

  it("returns no candidates for unmatched search", () => {
    expect(
      filterCandidatesByService(
        candidates,
        "payment-service",
      ),
    ).toEqual([])
  })
})

describe("Root Cause Score Visualization", () => {
  const candidates =
    transformRootCauseCandidates(sampleCandidates)

  it("calculates maximum absolute score", () => {
    expect(
      getMaximumAbsoluteScore(candidates),
    ).toBe(105)
  })

  it("handles empty maximum score", () => {
    expect(
      getMaximumAbsoluteScore([]),
    ).toBe(0)
  })

  it("calculates full score bar width", () => {
    expect(getScoreBarWidth(105, 105)).toBe(100)
  })

  it("calculates proportional score bar width", () => {
    expect(getScoreBarWidth(50, 100)).toBe(50)
  })

  it("visualizes negative score magnitude", () => {
    expect(getScoreBarWidth(-25, 100)).toBe(25)
  })

  it("handles zero maximum score", () => {
    expect(getScoreBarWidth(10, 0)).toBe(0)
  })

  it("limits bar width to 100", () => {
    expect(getScoreBarWidth(200, 100)).toBe(100)
  })

  it("handles invalid score values", () => {
    expect(getScoreBarWidth(NaN, 100)).toBe(0)
    expect(getScoreBarWidth(10, Infinity)).toBe(0)
  })
})

describe("Root Cause Evidence Breakdown", () => {
  const candidates =
    transformRootCauseCandidates(sampleCandidates)

  it("calculates a consistent score breakdown", () => {
    const result = getScoreBreakdown(candidates[0])

    expect(result.totalScore).toBe(105)
    expect(result.baseScore).toBe(95)
    expect(result.graphScore).toBe(10)
    expect(result.calculatedScore).toBe(105)
    expect(result.breakdownAvailable).toBe(true)
    expect(result.isConsistent).toBe(true)
  })

  it("detects inconsistent score calculations", () => {
    const result = getScoreBreakdown({
      ...candidates[0],
      score: 200,
    })

    expect(result.isConsistent).toBe(false)
  })

  it("handles missing breakdown values", () => {
    const result = getScoreBreakdown({
      ...candidates[0],
      baseScore: null,
    })

    expect(result.breakdownAvailable).toBe(false)
    expect(result.calculatedScore).toBeNull()
    expect(result.isConsistent).toBeNull()
  })

  it("supports negative score calculations", () => {
    const result = getScoreBreakdown(candidates[2])

    expect(result.calculatedScore).toBe(-10)
    expect(result.isConsistent).toBe(true)
  })

  it("handles floating-point precision", () => {
    const result = getScoreBreakdown({
      ...candidates[0],
      score: 0.3,
      baseScore: 0.1,
      graphScore: 0.2,
    })

    expect(result.isConsistent).toBe(true)
  })
})