import type { JsonObject } from "./api.types"

export type AnomalyDetectionStatus =
  | "MODEL_UNAVAILABLE"
  | "NO_DATA"
  | "INSUFFICIENT_DATA"
  | "ANOMALIES_DETECTED"
  | "NO_ANOMALIES_DETECTED"

export type AnomalyPrediction =
  | "NORMAL"
  | "ANOMALOUS"

export interface TraceFeatures {
  duration_ms: number
  log_count: number
  service_count: number

  info_count: number
  warning_count: number
  error_count: number

  error_ratio: number
  warning_ratio: number

  service_transition_count: number

  max_event_gap_ms: number
  avg_event_gap_ms: number

  unique_message_ratio: number
}

export interface AnomalyResult {
  trace_id: string
  prediction: AnomalyPrediction

  anomaly_score: number
  threshold: number
  score_margin: number

  error_free: boolean
  explanation_status: string

  indicators: unknown[]
  features: Partial<TraceFeatures>
}

export interface AnomalySummary {
  total_input_logs: number
  total_correlated_traces: number
  uncorrelated_logs: number

  analyzed_traces: number
  skipped_traces: number

  normal_traces: number
  anomalous_traces: number
  error_free_anomalies: number

  anomaly_rate: number
}

export interface AnomalyDetectionResult {
  status: AnomalyDetectionStatus

  message?: string

  model_version?: string
  algorithm?: string
  feature_set?: string

  summary?: AnomalySummary

  anomalies: AnomalyResult[]
  predictions: AnomalyResult[]

  skipped_traces?: unknown[]

  processing_time_ms?: number
}

export type MLModelInformation = JsonObject