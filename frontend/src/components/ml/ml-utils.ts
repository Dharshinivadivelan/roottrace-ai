export type PredictionStatus =
  | "NORMAL"
  | "ANOMALOUS"

export type PredictionFilter =
  | "ALL"
  | "NORMAL"
  | "ANOMALOUS"
  | "ERROR_FREE"

export interface MLPrediction {
  traceId: string
  prediction: PredictionStatus
  anomalyScore: number
  threshold: number | null
  scoreMargin: number | null
  errorFree: boolean | null
  explanationStatus: string
  indicators: unknown[]
  features: Record<string, number>
}

export interface MLAnalysis {
  status: string
  modelVersion: string | null
  algorithm: string | null
  featureSet: string | null
  message: string | null
  processingTimeMs: number | null
  predictions: MLPrediction[]
  skippedTraces: number | null
}

export interface MLStatistics {
  analyzedTraces: number
  normalTraces: number
  anomalousTraces: number
  errorFreeAnomalies: number
  anomalyRate: number | null
  highestAnomalyScore: number | null
}

export interface FeatureItem {
  name: string
  label: string
  value: number
  unit: string
}

function asRecord(
  value: unknown,
): Record<string, unknown> | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return null
  }

  return value as Record<string, unknown>
}

function asNumber(
  value: unknown,
): number | null {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? value
    : null
}

function asString(
  value: unknown,
): string | null {
  return typeof value === "string" &&
    value.trim().length > 0
    ? value.trim()
    : null
}

function asCount(
  value: unknown,
): number | null {
  const count = asNumber(value)

  return count !== null &&
    Number.isInteger(count) &&
    count >= 0
    ? count
    : null
}

export function transformFeatures(
  input: unknown,
): Record<string, number> {
  const data = asRecord(input)

  if (!data) {
    return {}
  }

  return Object.fromEntries(
    Object.entries(data).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" &&
        Number.isFinite(entry[1]),
    ),
  )
}

export function transformPrediction(
  input: unknown,
): MLPrediction | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const traceId = asString(data.trace_id)

  const anomalyScore = asNumber(
    data.anomaly_score,
  )

  if (
    !traceId ||
    anomalyScore === null ||
    (
      data.prediction !== "NORMAL" &&
      data.prediction !== "ANOMALOUS"
    )
  ) {
    return null
  }

  return {
    traceId,

    prediction: data.prediction,

    anomalyScore,

    threshold: asNumber(data.threshold),

    scoreMargin: asNumber(data.score_margin),

    errorFree:
      typeof data.error_free === "boolean"
        ? data.error_free
        : null,

    explanationStatus:
      asString(data.explanation_status) ??
      "UNKNOWN",

    indicators: Array.isArray(data.indicators)
      ? data.indicators
      : [],

    features: transformFeatures(
      data.features,
    ),
  }
}

export function transformPredictions(
  input: unknown,
): MLPrediction[] {
  if (!Array.isArray(input)) {
    return []
  }

  const predictions = new Map<
    string,
    MLPrediction
  >()

  for (const item of input) {
    const prediction =
      transformPrediction(item)

    if (
      prediction &&
      !predictions.has(prediction.traceId)
    ) {
      predictions.set(
        prediction.traceId,
        prediction,
      )
    }
  }

  return [...predictions.values()].sort(
    (first, second) =>
      second.anomalyScore -
        first.anomalyScore ||
      first.traceId.localeCompare(
        second.traceId,
      ),
  )
}

export function transformMLAnalysis(
  input: unknown,
): MLAnalysis | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const summary = asRecord(data.summary)

  const predictions =
    transformPredictions(data.predictions)

  return {
    status:
      asString(data.status) ?? "UNKNOWN",

    modelVersion:
      asString(data.model_version),

    algorithm:
      asString(data.algorithm),

    featureSet:
      asString(data.feature_set),

    message:
      asString(data.message),

    processingTimeMs:
      asNumber(data.processing_time_ms),

    predictions,

    skippedTraces:
      asCount(summary?.skipped_traces) ??
      (
        Array.isArray(data.skipped_traces)
          ? data.skipped_traces.length
          : null
      ),
  }
}

export function extractMLAnalysis(
  investigation: unknown,
): MLAnalysis | null {
  const data = asRecord(investigation)

  if (!data) {
    return null
  }

  return transformMLAnalysis(
    data.anomaly_detection,
  )
}

export function getMLStatistics(
  predictions: MLPrediction[],
): MLStatistics {
  const anomalies = predictions.filter(
    (item) =>
      item.prediction === "ANOMALOUS",
  )

  const normal = predictions.filter(
    (item) =>
      item.prediction === "NORMAL",
  )

  const errorFreeAnomalies =
    anomalies.filter(
      (item) => item.errorFree === true,
    )

  const highestAnomalyScore =
    anomalies.length > 0
      ? anomalies.reduce(
          (highest, item) =>
            Math.max(
              highest,
              item.anomalyScore,
            ),
          -Infinity,
        )
      : null

  return {
    analyzedTraces: predictions.length,

    normalTraces: normal.length,

    anomalousTraces: anomalies.length,

    errorFreeAnomalies:
      errorFreeAnomalies.length,

    anomalyRate:
      predictions.length > 0
        ? (
            anomalies.length /
            predictions.length
          ) * 100
        : null,

    highestAnomalyScore,
  }
}

export function filterPredictions(
  predictions: MLPrediction[],
  filter: PredictionFilter,
  search = "",
): MLPrediction[] {
  const query = search.trim().toLowerCase()

  return predictions.filter((item) => {
    const matchesSearch =
      !query ||
      item.traceId
        .toLowerCase()
        .includes(query)

    if (!matchesSearch) {
      return false
    }

    switch (filter) {
      case "NORMAL":
        return item.prediction === "NORMAL"

      case "ANOMALOUS":
        return item.prediction === "ANOMALOUS"

      case "ERROR_FREE":
        return (
          item.prediction === "ANOMALOUS" &&
          item.errorFree === true
        )

      default:
        return true
    }
  })
}

export function getHighestAnomaly(
  predictions: MLPrediction[],
): MLPrediction | null {
  const anomalies = predictions.filter(
    (item) =>
      item.prediction === "ANOMALOUS",
  )

  if (anomalies.length === 0) {
    return null
  }

  return anomalies.reduce(
    (highest, current) =>
      current.anomalyScore >
      highest.anomalyScore
        ? current
        : highest,
  )
}

export function getScoreComparison(
  prediction: MLPrediction,
) {
  const score = prediction.anomalyScore

  const threshold = prediction.threshold

  const calculatedMargin =
    threshold === null
      ? null
      : score - threshold

  const maximum = Math.max(
    Math.abs(score),
    Math.abs(threshold ?? 0),
  )

  return {
    score,

    threshold,

    reportedMargin:
      prediction.scoreMargin,

    calculatedMargin,

    scoreWidth:
      maximum > 0
        ? (
            Math.abs(score) / maximum
          ) * 100
        : 0,

    thresholdWidth:
      threshold !== null && maximum > 0
        ? (
            Math.abs(threshold) / maximum
          ) * 100
        : 0,

    exceedsThreshold:
      threshold === null
        ? null
        : score > threshold,
  }
}

const FEATURE_LABELS: Record<
  string,
  { label: string; unit: string }
> = {
  duration_ms: {
    label: "Trace Duration",
    unit: "ms",
  },

  log_count: {
    label: "Total Logs",
    unit: "",
  },

  service_count: {
    label: "Service Count",
    unit: "",
  },

  info_count: {
    label: "Information Logs",
    unit: "",
  },

  warning_count: {
    label: "Warning Logs",
    unit: "",
  },

  error_count: {
    label: "Error Logs",
    unit: "",
  },

  error_ratio: {
    label: "Error Ratio",
    unit: "ratio",
  },

  warning_ratio: {
    label: "Warning Ratio",
    unit: "ratio",
  },

  service_transition_count: {
    label: "Service Transitions",
    unit: "",
  },

  max_event_gap_ms: {
    label: "Maximum Event Gap",
    unit: "ms",
  },

  avg_event_gap_ms: {
    label: "Average Event Gap",
    unit: "ms",
  },

  unique_message_ratio: {
    label: "Unique Message Ratio",
    unit: "ratio",
  },
}

export function getFeatureItems(
  features: Record<string, number>,
): FeatureItem[] {
  return Object.entries(features).map(
    ([name, value]) => {
      const metadata = FEATURE_LABELS[name]

      return {
        name,

        label:
          metadata?.label ??
          name
            .replaceAll("_", " ")
            .replace(
              /\b\w/g,
              (letter) =>
                letter.toUpperCase(),
            ),

        value,

        unit: metadata?.unit ?? "",
      }
    },
  )
}

export function formatFeatureValue(
  feature: FeatureItem,
): string {
  if (feature.unit === "ratio") {
    return `${(
      feature.value * 100
    ).toFixed(2)}%`
  }

  if (feature.unit === "ms") {
    return `${feature.value.toFixed(2)} ms`
  }

  return Number.isInteger(feature.value)
    ? String(feature.value)
    : feature.value.toFixed(4)
}

export function formatAnomalyScore(
  score: number | null,
): string {
  return score === null ||
    !Number.isFinite(score)
    ? "N/A"
    : score.toFixed(4)
}

export function formatMLStatus(
  status: string,
): string {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letter) => letter.toUpperCase(),
    )
}