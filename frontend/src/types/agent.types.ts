import type { JsonObject } from "./api.types"

export type AgentName =
  | "coordinator_agent"
  | "evidence_agent"
  | "hypothesis_agent"
  | "verification_agent"
  | "contradiction_agent"
  | "remediation_agent"
  | "report_agent"

export type InvestigationStatus =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "PARTIAL"
  | "FAILED"

export type EvidenceType =
  | "LOG"
  | "TRACE"
  | "GRAPH"
  | "FAILURE_PROPAGATION"
  | "ROOT_CAUSE"
  | "ML_ANOMALY"

export type HypothesisStatus =
  | "PROPOSED"
  | "SUPPORTED"
  | "CONTRADICTED"
  | "INSUFFICIENT_EVIDENCE"

export type AgentExecutionStatus =
  | "SUCCESS"
  | "FAILED"
  | "SKIPPED"

export interface Evidence {
  evidence_id: string
  evidence_type: EvidenceType

  source: string
  description: string

  service: string | null
  trace_id: string | null

  details: JsonObject
  created_at: string
}

export interface Hypothesis {
  hypothesis_id: string

  title: string
  description: string

  suspected_service: string | null
  status: HypothesisStatus

  supporting_evidence_ids: string[]
  opposing_evidence_ids: string[]

  missing_evidence: string[]
  reasoning: string

  created_at: string
}

export interface Contradiction {
  contradiction_id: string
  hypothesis_id: string
  description: string
  evidence_ids: string[]
}

export interface RemediationRecommendation {
  recommendation_id: string
  hypothesis_id: string | null

  title: string
  description: string

  priority: number

  evidence_ids: string[]
  requires_human_approval: boolean
}

export interface AgentExecutionRecord {
  execution_id: string
  agent_name: AgentName

  iteration: number

  request_id: string | null
  response_id: string | null

  status: AgentExecutionStatus

  started_at: string
  completed_at: string

  duration_ms: number

  message: string
  error: string | null
}

export interface AgentResponse {
  response_id: string
  request_id: string
  investigation_id: string

  agent_name: AgentName
  status: AgentExecutionStatus

  message: string
  output: JsonObject
  error: string | null

  duration_ms: number
  created_at: string
}

export interface InvestigationStateSummary {
  investigation_id: string
  source_investigation_id: string | null

  status: InvestigationStatus

  total_evidence: number
  total_hypotheses: number
  total_contradictions: number
  total_recommendations: number
  total_agent_executions: number

  missing_information_count: number
  error_count: number

  iteration_count: number
  max_iterations: number

  report_available: boolean
}