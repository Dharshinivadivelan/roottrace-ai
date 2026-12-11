import type {
  JsonObject,
  UploadedFileInformation,
} from "./api.types"

import type {
  Evidence,
  Hypothesis,
  Contradiction,
  RemediationRecommendation,
  InvestigationStatus,
  InvestigationStateSummary,
} from "./agent.types"

import type {
  AgentRecoveryResult,
  IterationHistory,
  RecoverySummary,
  ExecutionHistory,
} from "./execution.types"

import type {
  InvestigationReport,
  ReliabilityEvaluation,
} from "./report.types"

import type {
  CoreInvestigationResult,
} from "./investigation.types"

import type {
  IngestionResult,
} from "./log.types"

export interface IntegratedInvestigationResult {
  agent_system_version: string

  investigation_id: string
  source_investigation_id: string | null

  status: InvestigationStatus

  agent_processing_time_ms: number
  total_processing_time_ms?: number

  iterations_completed: number
  max_iterations: number
  stop_reason: string

  summary: InvestigationStateSummary

  investigation: CoreInvestigationResult

  iteration_history: IterationHistory[]
  finalization_history: AgentRecoveryResult[]

  recovery_summary: RecoverySummary
  execution_history: ExecutionHistory

  reliability: ReliabilityEvaluation

  unresolved_hypotheses: unknown

  evidence: Evidence[]
  hypotheses: Hypothesis[]
  contradictions: Contradiction[]

  recommendations: RemediationRecommendation[]

  missing_information: string[]
  errors: string[]

  final_report: InvestigationReport | null

  state: JsonObject
}

export interface ScenarioInvestigationResponse {
  source: "simulated_incident"

  scenario: string
  background_logs: number
  total_logs: number

  status: InvestigationStatus

  investigation: IntegratedInvestigationResult
}

export type ExternalInvestigationStatus =
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "NO_DATA"
  | "INGESTION_FAILED"
  | "INVESTIGATION_FAILED"

export interface ExternalInvestigationResponse {
  source: "external_logs" | "uploaded_file"

  status: ExternalInvestigationStatus

  ingestion: IngestionResult

  investigation: IntegratedInvestigationResult | null

  file?: UploadedFileInformation
}

export type InvestigationApiResponse =
  | ScenarioInvestigationResponse
  | ExternalInvestigationResponse