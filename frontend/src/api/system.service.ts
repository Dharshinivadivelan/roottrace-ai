import {
  API_CONFIG,
  API_ENDPOINTS,
} from "./config"

import { apiGet } from "./client"

import { validateAgentStatus } from "./validators"

import type {
  AgentSystemStatus,
  MLModelInformation,
} from "@/types"

export async function getAgentSystemStatus(
  signal?: AbortSignal,
): Promise<AgentSystemStatus> {
  const response = await apiGet<unknown>(
    API_ENDPOINTS.agentStatus,
    {
      timeout: API_CONFIG.healthCheckTimeout,
      signal,
    },
  )

  return validateAgentStatus(response)
}

export async function getMLModelInformation(
  signal?: AbortSignal,
): Promise<MLModelInformation> {
  return apiGet<MLModelInformation>(
    API_ENDPOINTS.mlModel,
    { signal },
  )
}