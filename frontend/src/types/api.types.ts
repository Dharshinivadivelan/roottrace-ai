export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }

export type JsonObject = Record<string, JsonValue>

export interface ApiValidationError {
  loc: (string | number)[]
  msg: string
  type: string
}

export interface ApiErrorResponse {
  detail: string | ApiValidationError[]
}

export interface LLMProviderInformation {
  provider?: string
  available: boolean
  mode?: string
  model?: string
}

export interface AgentSystemStatus {
  system: string
  version: string
  status: string
  registered_agents: string[]
  active_pipeline: string[]
  llm_provider: LLMProviderInformation
  configuration: JsonObject
  capabilities: JsonObject
}

export interface UploadedFileInformation {
  filename: string
  size_bytes: number
  total_logs: number
  format: string
}