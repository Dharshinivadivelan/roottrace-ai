import { useQuery } from "@tanstack/react-query"

import {
  getAgentSystemStatus,
  getMLModelInformation,
} from "@/api/system.service"

import {
  getScenarios,
} from "@/api/investigation.service"

export const SYSTEM_QUERY_KEYS = {
  agentStatus: ["system", "agent-status"] as const,

  mlModel: ["system", "ml-model"] as const,

  scenarios: ["system", "scenarios"] as const,
}

export function useAgentSystemStatus() {
  return useQuery({
    queryKey: SYSTEM_QUERY_KEYS.agentStatus,

    queryFn: ({ signal }) =>
      getAgentSystemStatus(signal),

    refetchInterval: 30_000,
  })
}

export function useMLModelInformation() {
  return useQuery({
    queryKey: SYSTEM_QUERY_KEYS.mlModel,

    queryFn: ({ signal }) =>
      getMLModelInformation(signal),

    staleTime: 60_000,
  })
}

export function useScenarios() {
  return useQuery({
    queryKey: SYSTEM_QUERY_KEYS.scenarios,

    queryFn: ({ signal }) =>
      getScenarios(signal),

    staleTime: 5 * 60_000,
  })
}