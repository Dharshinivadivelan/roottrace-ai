import type {
  AgentName,
  AgentResponse,
  AgentExecutionRecord,
  AgentExecutionStatus,
} from "./agent.types"

import type { JsonObject } from "./api.types"

export type FailureCategory =
  | "TRANSIENT"
  | "VALIDATION"
  | "CONFIGURATION"
  | "EXECUTION"
  | "UNKNOWN"

export type FailureAction =
  | "CONTINUE"
  | "RETRY"
  | "CONTINUE_PARTIAL"
  | "STOP"

export interface AgentRecoveryResult {
  agent_name: AgentName
  critical: boolean

  final_status: AgentExecutionStatus
  final_action: FailureAction

  total_attempts: number
  retries_completed: number

  recovered: boolean
  should_continue: boolean
  partial_result: boolean

  failure_categories: FailureCategory[]

  attempts: JsonObject[]
  final_response: AgentResponse
}

export interface RecoverySummary {
  total_agent_invocations: number
  total_attempts: number
  total_retries: number

  recovered_invocations: number
  unresolved_agent_failures: number
}

export interface IterationEvaluation {
  iteration: number
  max_iterations: number

  progress_detected: boolean

  total_hypotheses: number
  unresolved_hypotheses: number
  unresolved_hypothesis_ids: string[]

  total_contradictions: number

  should_continue: boolean
  stop_reason: string | null
}

export interface IterationHistory {
  iteration: number
  agent_results: AgentRecoveryResult[]
  evaluation: IterationEvaluation | null
}

export interface ExecutionStatistics {
  total_executions: number
  successful_executions: number
  failed_executions: number
  skipped_executions: number

  success_rate: number | null

  total_agent_duration_ms: number
  average_duration_ms: number
  minimum_duration_ms: number
  maximum_duration_ms: number

  unique_agents: number
}

export interface ExecutionTimelineEntry
  extends AgentExecutionRecord {
  sequence: number
}

export interface ExecutionHistory {
  investigation_id: string

  statistics: ExecutionStatistics

  agent_statistics: unknown
  iteration_statistics: unknown

  timeline: ExecutionTimelineEntry[]

  failure_history: unknown[]
  slowest_execution: JsonObject | null
}