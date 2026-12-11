import type { JsonObject } from "./api.types"
import type { AnomalyDetectionResult } from "./ml.types"

export type IncidentStatus =
  | "HEALTHY"
  | "FAILURE_DETECTED"
  | "WARNING_DETECTED"
  | "ANOMALIES_DETECTED"
  | "INCOMPLETE_DATA"
  | "INSUFFICIENT_DATA"
  | "ML_ANALYSIS_INCOMPLETE"
  | "NO_DATA"

export interface RootCauseCandidate {
  trace_id: string
  service: string
  score: number
  base_score: number
  graph_score: number
  reasons: string[]
}

export interface IncidentSummary {
  status: IncidentStatus
  combined_status: IncidentStatus

  total_logs: number
  total_traces: number

  failed_traces: number
  warning_traces: number
  healthy_traces: number

  uncorrelated_logs: number

  total_services: number
  total_service_connections: number

  root_cause_candidates: RootCauseCandidate[]
}

export interface CoreInvestigationResult {
  investigation_id: string
  investigated_at: string
  engine_version: string
  processing_time_ms: number

  summary: IncidentSummary

  trace_analysis: JsonObject
  service_graph: JsonObject
  failure_propagation: JsonObject
  root_cause_ranking: JsonObject

  anomaly_detection: AnomalyDetectionResult
}