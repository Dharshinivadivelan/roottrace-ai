import type { JsonObject } from "./api.types"

export type LogLevel =
  | "INFO"
  | "WARNING"
  | "ERROR"

export interface LogEntry {
  timestamp: string
  service: string
  level: LogLevel
  message: string
  trace_id: string | null
}

export interface IngestionSummary {
  status: string
  total_received: number
  accepted_logs: number
  rejected_logs: number
  correlated_logs: number
  uncorrelated_logs: number
  acceptance_rate: number
}

export interface IngestionResult {
  ingestion_id: string
  summary: IngestionSummary
  rejected_logs: JsonObject[]
}

export interface ExternalLogsRequest {
  logs: unknown[]
  max_iterations: number
}

export interface ScenarioInvestigationOptions {
  noise_count: number
  max_iterations: number
}