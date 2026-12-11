import type { JsonObject } from "./api.types"

import type {
  ExecutionStatistics,
  RecoverySummary,
} from "./execution.types"

import type {
  InvestigationStatus,
} from "./agent.types"

export interface InvestigationReport {
  report_version: string
  report_title: string

  investigation_id: string
  source_investigation_id: string | null

  generated_at: string

  executive_summary: JsonObject
  incident_overview: JsonObject
  evidence_analysis: JsonObject

  root_cause_candidates: unknown
  hypothesis_analysis: JsonObject

  contradictions: unknown
  missing_information: unknown

  recommended_actions: JsonObject
  investigation_limitations: unknown
  investigation_statistics: JsonObject

  readable_report: string

  final_investigation_status?: InvestigationStatus
  stop_reason?: string

  execution_statistics?: ExecutionStatistics
  recovery_summary?: RecoverySummary
}

export interface ReliabilityEvaluation {
  evidence_grounding: JsonObject
  reliability_indicators: JsonObject
  recommendation_safety: JsonObject
}