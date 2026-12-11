import { describe, expect, it } from "vitest"

import {
  transformFeatures,
  transformPrediction,
  transformPredictions,
  transformMLAnalysis,
  extractMLAnalysis,
  getMLStatistics,
  filterPredictions,
  getHighestAnomaly,
  getScoreComparison,
  getFeatureItems,
  formatFeatureValue,
  formatAnomalyScore,
  formatMLStatus,
} from "./ml-utils"

const anomalousTrace = {
  trace_id: "trace-001",
  prediction: "ANOMALOUS",
  anomaly_score: 6.1774,
  threshold: 1.7158,
  score_margin: 4.4616,
  error_free: false,
  explanation_status: "AVAILABLE",
  indicators: [
    {
      feature: "duration_ms",
      description: "Unusual trace duration",
    },
  ],
  features: {
    duration_ms: 3545,
    log_count: 5,
    service_count: 3,
    error_count: 3,
    error_ratio: 0.6,
  },
}

const normalTrace = {
  trace_id: "trace-002",
  prediction: "NORMAL",
  anomaly_score: 0.9,
  threshold: 1.7158,
  score_margin: -0.8158,
  error_free: true,
  explanation_status: "NOT_REQUIRED",
  indicators: [],
  features: {
    duration_ms: 250,
    log_count: 5,
    error_count: 0,
    error_ratio: 0,
  },
}

const errorFreeAnomaly = {
  trace_id: "trace-003",
  prediction: "ANOMALOUS",
  anomaly_score: 8.5,
  threshold: 1.7158,
  score_margin: 6.7842,
  error_free: true,
  explanation_status: "AVAILABLE",
  indicators: ["Unusual latency"],
  features: {
    duration_ms: 8500,
    error_count: 0,
    error_ratio: 0,
  },
}

const samplePredictions = [
  anomalousTrace,
  normalTrace,
  errorFreeAnomaly,
]

const sampleAnalysis = {
  status: "ANOMALIES_DETECTED",
  model_version: "1.0.0",
  algorithm: "lof",
  feature_set: "full",
  processing_time_ms: 4.78,
  summary: {
    skipped_traces: 0,
  },
  predictions: samplePredictions,
}

describe("ML Feature Transformation", () => {
  it("preserves valid numerical features", () => {
    expect(
      transformFeatures({
        duration_ms: 1000,
        error_ratio: 0.5,
      }),
    ).toEqual({
      duration_ms: 1000,
      error_ratio: 0.5,
    })
  })

  it("rejects invalid feature values", () => {
    expect(
      transformFeatures({
        valid: 10,
        invalid: "10",
        missing: null,
        infinite: Infinity,
        nan: NaN,
      }),
    ).toEqual({
      valid: 10,
    })
  })

  it("handles null features", () => {
    expect(transformFeatures(null)).toEqual({})
  })

  it("rejects array features", () => {
    expect(
      transformFeatures([1, 2, 3]),
    ).toEqual({})
  })

  it("preserves zero and negative values", () => {
    expect(
      transformFeatures({
        zero: 0,
        negative: -1,
      }),
    ).toEqual({
      zero: 0,
      negative: -1,
    })
  })
})

describe("ML Prediction Transformation", () => {
  it("transforms a valid anomalous prediction", () => {
    const result =
      transformPrediction(anomalousTrace)

    expect(result?.traceId).toBe("trace-001")
    expect(result?.prediction).toBe("ANOMALOUS")
    expect(result?.anomalyScore).toBe(6.1774)
    expect(result?.threshold).toBe(1.7158)
  })

  it("transforms a normal prediction", () => {
    const result =
      transformPrediction(normalTrace)

    expect(result?.prediction).toBe("NORMAL")
    expect(result?.errorFree).toBe(true)
  })

  it("preserves error-free anomalies", () => {
    const result =
      transformPrediction(errorFreeAnomaly)

    expect(result?.prediction).toBe("ANOMALOUS")
    expect(result?.errorFree).toBe(true)
  })

  it("rejects missing trace IDs", () => {
    expect(
      transformPrediction({
        ...anomalousTrace,
        trace_id: undefined,
      }),
    ).toBeNull()
  })

  it("rejects empty trace IDs", () => {
    expect(
      transformPrediction({
        ...anomalousTrace,
        trace_id: " ",
      }),
    ).toBeNull()
  })

  it("rejects unsupported prediction statuses", () => {
    expect(
      transformPrediction({
        ...anomalousTrace,
        prediction: "UNKNOWN",
      }),
    ).toBeNull()
  })

  it("rejects non-numeric anomaly scores", () => {
    expect(
      transformPrediction({
        ...anomalousTrace,
        anomaly_score: "6.1774",
      }),
    ).toBeNull()
  })

  it("rejects non-finite anomaly scores", () => {
    expect(
      transformPrediction({
        ...anomalousTrace,
        anomaly_score: Infinity,
      }),
    ).toBeNull()

    expect(
      transformPrediction({
        ...anomalousTrace,
        anomaly_score: NaN,
      }),
    ).toBeNull()
  })

  it("preserves negative anomaly scores", () => {
    const result = transformPrediction({
      ...normalTrace,
      anomaly_score: -0.5,
    })

    expect(result?.anomalyScore).toBe(-0.5)
  })

  it("handles missing optional fields", () => {
    const result = transformPrediction({
      trace_id: "trace-004",
      prediction: "NORMAL",
      anomaly_score: 0.5,
    })

    expect(result?.threshold).toBeNull()
    expect(result?.scoreMargin).toBeNull()
    expect(result?.errorFree).toBeNull()
    expect(result?.indicators).toEqual([])
    expect(result?.features).toEqual({})
    expect(result?.explanationStatus).toBe("UNKNOWN")
  })

  it("preserves explanation indicators", () => {
    const result =
      transformPrediction(anomalousTrace)

    expect(result?.indicators).toEqual(
      anomalousTrace.indicators,
    )
  })

  it("rejects invalid prediction objects", () => {
    expect(transformPrediction(null)).toBeNull()
    expect(transformPrediction([])).toBeNull()
    expect(transformPrediction("invalid")).toBeNull()
  })
})

describe("ML Prediction Collection", () => {
  it("transforms multiple predictions", () => {
    expect(
      transformPredictions(samplePredictions),
    ).toHaveLength(3)
  })

  it("sorts predictions by descending anomaly score", () => {
    const result =
      transformPredictions(samplePredictions)

    expect(
      result.map((item) => item.anomalyScore),
    ).toEqual([8.5, 6.1774, 0.9])
  })

  it("removes duplicate trace IDs", () => {
    const result = transformPredictions([
      anomalousTrace,
      anomalousTrace,
    ])

    expect(result).toHaveLength(1)
  })

  it("keeps the first valid duplicate prediction", () => {
    const result = transformPredictions([
      anomalousTrace,
      {
        ...anomalousTrace,
        anomaly_score: 99,
      },
    ])

    expect(result[0].anomalyScore).toBe(6.1774)
  })

  it("ignores malformed predictions", () => {
    const result = transformPredictions([
      anomalousTrace,
      null,
      {},
      "invalid",
    ])

    expect(result).toHaveLength(1)
  })

  it("handles empty and invalid collections", () => {
    expect(transformPredictions([])).toEqual([])
    expect(transformPredictions(null)).toEqual([])
    expect(transformPredictions({})).toEqual([])
  })
})

describe("ML Analysis Extraction", () => {
  it("extracts model configuration", () => {
    const result =
      transformMLAnalysis(sampleAnalysis)

    expect(result?.modelVersion).toBe("1.0.0")
    expect(result?.algorithm).toBe("lof")
    expect(result?.featureSet).toBe("full")
    expect(result?.processingTimeMs).toBe(4.78)
  })

  it("extracts analysis from investigation data", () => {
    const result = extractMLAnalysis({
      anomaly_detection: sampleAnalysis,
    })

    expect(result?.predictions).toHaveLength(3)
    expect(result?.status).toBe("ANOMALIES_DETECTED")
  })

  it("handles unavailable models", () => {
    const result = transformMLAnalysis({
      status: "MODEL_UNAVAILABLE",
      message: "Model could not be loaded",
      predictions: [],
    })

    expect(result?.status).toBe("MODEL_UNAVAILABLE")
    expect(result?.predictions).toEqual([])
    expect(result?.algorithm).toBeNull()
  })

  it("handles missing analysis data", () => {
    expect(extractMLAnalysis({})).toBeNull()
    expect(extractMLAnalysis(null)).toBeNull()
  })

  it("extracts skipped trace count", () => {
    const result = transformMLAnalysis({
      ...sampleAnalysis,
      summary: {
        skipped_traces: 4,
      },
    })

    expect(result?.skippedTraces).toBe(4)
  })

  it("supports skipped trace array fallback", () => {
    const result = transformMLAnalysis({
      status: "INSUFFICIENT_DATA",
      skipped_traces: [
        { trace_id: "trace-004" },
        { trace_id: "trace-005" },
      ],
    })

    expect(result?.skippedTraces).toBe(2)
  })
})

describe("ML Detection Statistics", () => {
  const predictions =
    transformPredictions(samplePredictions)

  it("calculates analyzed trace count", () => {
    expect(
      getMLStatistics(predictions).analyzedTraces,
    ).toBe(3)
  })

  it("calculates normal and anomalous counts", () => {
    const result = getMLStatistics(predictions)

    expect(result.normalTraces).toBe(1)
    expect(result.anomalousTraces).toBe(2)
  })

  it("counts only anomalous error-free traces", () => {
    expect(
      getMLStatistics(predictions).errorFreeAnomalies,
    ).toBe(1)
  })

  it("calculates observed anomaly rate", () => {
    expect(
      getMLStatistics(predictions).anomalyRate,
    ).toBeCloseTo(66.6667, 4)
  })

  it("identifies highest anomaly score", () => {
    expect(
      getMLStatistics(predictions).highestAnomalyScore,
    ).toBe(8.5)
  })

  it("handles empty predictions", () => {
    const result = getMLStatistics([])

    expect(result.analyzedTraces).toBe(0)
    expect(result.normalTraces).toBe(0)
    expect(result.anomalousTraces).toBe(0)
    expect(result.errorFreeAnomalies).toBe(0)
    expect(result.anomalyRate).toBeNull()
    expect(result.highestAnomalyScore).toBeNull()
  })

  it("handles normal-only investigations", () => {
    const result = getMLStatistics(
      transformPredictions([normalTrace]),
    )

    expect(result.anomalyRate).toBe(0)
    expect(result.highestAnomalyScore).toBeNull()
  })
})

describe("ML Prediction Filtering", () => {
  const predictions =
    transformPredictions(samplePredictions)

  it("returns all predictions", () => {
    expect(
      filterPredictions(predictions, "ALL"),
    ).toHaveLength(3)
  })

  it("filters anomalous predictions", () => {
    expect(
      filterPredictions(predictions, "ANOMALOUS"),
    ).toHaveLength(2)
  })

  it("filters normal predictions", () => {
    expect(
      filterPredictions(predictions, "NORMAL"),
    ).toHaveLength(1)
  })

  it("filters error-free anomalies", () => {
    const result = filterPredictions(
      predictions,
      "ERROR_FREE",
    )

    expect(result).toHaveLength(1)
    expect(result[0].traceId).toBe("trace-003")
  })

  it("supports case-insensitive trace search", () => {
    expect(
      filterPredictions(
        predictions,
        "ALL",
        "TRACE-001",
      ),
    ).toHaveLength(1)
  })

  it("combines search and prediction filters", () => {
    expect(
      filterPredictions(
        predictions,
        "NORMAL",
        "trace-001",
      ),
    ).toEqual([])
  })

  it("handles unmatched trace searches", () => {
    expect(
      filterPredictions(
        predictions,
        "ALL",
        "unknown",
      ),
    ).toEqual([])
  })
})

describe("Highest Anomaly Selection", () => {
  it("selects the highest-scoring anomaly", () => {
    const result = getHighestAnomaly(
      transformPredictions(samplePredictions),
    )

    expect(result?.traceId).toBe("trace-003")
  })

  it("ignores normal predictions", () => {
    const result = getHighestAnomaly(
      transformPredictions([
        anomalousTrace,
        {
          ...normalTrace,
          anomaly_score: 100,
        },
      ]),
    )

    expect(result?.traceId).toBe("trace-001")
  })

  it("returns null when no anomalies exist", () => {
    expect(
      getHighestAnomaly(
        transformPredictions([normalTrace]),
      ),
    ).toBeNull()
  })
})

describe("Anomaly Score Comparison", () => {
  const prediction =
    transformPredictions([anomalousTrace])[0]

  it("calculates score margin", () => {
    const result =
      getScoreComparison(prediction)

    expect(result.calculatedMargin).toBeCloseTo(
      4.4616,
      4,
    )
  })

  it("identifies scores exceeding threshold", () => {
    expect(
      getScoreComparison(prediction).exceedsThreshold,
    ).toBe(true)
  })

  it("calculates relative visualization widths", () => {
    const result =
      getScoreComparison(prediction)

    expect(result.scoreWidth).toBe(100)
    expect(result.thresholdWidth).toBeCloseTo(
      (1.7158 / 6.1774) * 100,
      5,
    )
  })

  it("handles missing thresholds", () => {
    const result = getScoreComparison({
      ...prediction,
      threshold: null,
    })

    expect(result.calculatedMargin).toBeNull()
    expect(result.exceedsThreshold).toBeNull()
    expect(result.thresholdWidth).toBe(0)
  })

  it("handles zero score and threshold", () => {
    const result = getScoreComparison({
      ...prediction,
      anomalyScore: 0,
      threshold: 0,
    })

    expect(result.scoreWidth).toBe(0)
    expect(result.thresholdWidth).toBe(0)
    expect(result.exceedsThreshold).toBe(false)
  })

  it("handles negative score magnitudes", () => {
    const result = getScoreComparison({
      ...prediction,
      anomalyScore: -2,
      threshold: 4,
    })

    expect(result.scoreWidth).toBe(50)
    expect(result.thresholdWidth).toBe(100)
    expect(result.exceedsThreshold).toBe(false)
  })
})

describe("ML Display Formatting", () => {
  it("maps known feature labels", () => {
    const result = getFeatureItems({
      duration_ms: 1000,
    })

    expect(result[0].label).toBe("Trace Duration")
    expect(result[0].unit).toBe("ms")
  })

  it("formats unknown feature names", () => {
    const result = getFeatureItems({
      custom_feature: 10,
    })

    expect(result[0].label).toBe("Custom Feature")
  })

  it("formats milliseconds", () => {
    expect(
      formatFeatureValue({
        name: "duration_ms",
        label: "Trace Duration",
        value: 250,
        unit: "ms",
      }),
    ).toBe("250.00 ms")
  })

  it("formats ratios as percentages", () => {
    expect(
      formatFeatureValue({
        name: "error_ratio",
        label: "Error Ratio",
        value: 0.6,
        unit: "ratio",
      }),
    ).toBe("60.00%")
  })

  it("formats integer features", () => {
    expect(
      formatFeatureValue({
        name: "log_count",
        label: "Total Logs",
        value: 5,
        unit: "",
      }),
    ).toBe("5")
  })

  it("formats anomaly scores to four decimal places", () => {
    expect(
      formatAnomalyScore(6.1774123),
    ).toBe("6.1774")
  })

  it("handles unavailable anomaly scores", () => {
    expect(formatAnomalyScore(null)).toBe("N/A")
    expect(formatAnomalyScore(NaN)).toBe("N/A")
    expect(formatAnomalyScore(Infinity)).toBe("N/A")
  })

  it("formats ML status labels", () => {
    expect(
      formatMLStatus("ANOMALIES_DETECTED"),
    ).toBe("Anomalies Detected")
  })
})