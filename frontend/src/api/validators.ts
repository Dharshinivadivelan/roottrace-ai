import { ApiError } from "./errors"

import type {
  AgentSystemStatus,
  IntegratedInvestigationResult,
  ScenarioInvestigationResponse,
  ExternalInvestigationResponse,
} from "@/types"

export function isObject(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  )
}

const INVESTIGATION_STATUSES = new Set([
  "PENDING",
  "RUNNING",
  "COMPLETED",
  "PARTIAL",
  "FAILED",
])

const EXTERNAL_STATUSES = new Set([
  "SUCCESS",
  "PARTIAL_SUCCESS",
  "NO_DATA",
  "INGESTION_FAILED",
  "INVESTIGATION_FAILED",
])

function invalidResponse(message: string): never {
  throw new ApiError(
    message,
    "INVALID_RESPONSE",
  )
}

export function validateAgentStatus(
  data: unknown,
): AgentSystemStatus {
  if (
    !isObject(data) ||
    data.status !== "AVAILABLE" ||
    !Array.isArray(data.active_pipeline) ||
    !Array.isArray(data.registered_agents) ||
    !isObject(data.llm_provider)
  ) {
    invalidResponse(
      "Invalid agent system status response.",
    )
  }

  return data as unknown as AgentSystemStatus
}

export function validateIntegratedInvestigation(
  data: unknown,
): IntegratedInvestigationResult {
  if (!isObject(data)) {
    invalidResponse(
      "Invalid investigation response.",
    )
  }

  if (
    typeof data.investigation_id !== "string" ||
    typeof data.status !== "string" ||
    !INVESTIGATION_STATUSES.has(data.status) ||
    !isObject(data.summary) ||
    !isObject(data.investigation) ||
    !isObject(data.investigation.summary) ||
    !Array.isArray(data.evidence) ||
    !Array.isArray(data.hypotheses) ||
    !Array.isArray(data.contradictions) ||
    !Array.isArray(data.recommendations) ||
    !Array.isArray(data.iteration_history) ||
    !Array.isArray(data.finalization_history) ||
    !Array.isArray(data.missing_information) ||
    !Array.isArray(data.errors) ||
    !isObject(data.execution_history) ||
    !isObject(data.recovery_summary) ||
    !isObject(data.reliability)
  ) {
    invalidResponse(
      "The investigation response is missing required fields.",
    )
  }

  if (
    data.final_report !== null &&
    !isObject(data.final_report)
  ) {
    invalidResponse(
      "Invalid investigation report.",
    )
  }

  return data as unknown as IntegratedInvestigationResult
}

export function validateScenarioResponse(
  data: unknown,
): ScenarioInvestigationResponse {
  if (
    !isObject(data) ||
    data.source !== "simulated_incident" ||
    typeof data.scenario !== "string" ||
    typeof data.total_logs !== "number"
  ) {
    invalidResponse(
      "Invalid simulated investigation response.",
    )
  }

  validateIntegratedInvestigation(
    data.investigation,
  )

  return data as unknown as ScenarioInvestigationResponse
}

export function validateExternalResponse(
  data: unknown,
): ExternalInvestigationResponse {
  if (
    !isObject(data) ||
    (
      data.source !== "external_logs" &&
      data.source !== "uploaded_file"
    ) ||
    typeof data.status !== "string" ||
    !EXTERNAL_STATUSES.has(data.status) ||
    !isObject(data.ingestion) ||
    !isObject(data.ingestion.summary) ||
    !Array.isArray(data.ingestion.rejected_logs)
  ) {
    invalidResponse(
      "Invalid external investigation response.",
    )
  }

  if (data.investigation !== null) {
    validateIntegratedInvestigation(
      data.investigation,
    )
  } else if (
    data.status === "SUCCESS" ||
    data.status === "PARTIAL_SUCCESS"
  ) {
    invalidResponse(
      "Successful response is missing investigation results.",
    )
  }

  return data as unknown as ExternalInvestigationResponse
}