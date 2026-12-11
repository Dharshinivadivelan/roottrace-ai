export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "")

export const API_CONFIG = {
  baseUrl: API_BASE_URL,
  timeout: 120_000,
  healthCheckTimeout: 5_000,
} as const

export const API_ENDPOINTS = {
  root: "/",
  scenarios: "/scenarios",

  agentStatus: "/agents/status",

  investigateScenario: (scenario: string) =>
    `/agents/investigate/${encodeURIComponent(scenario)}`,

  investigateLogs: "/agents/investigate/logs",

  investigateFile: "/agents/investigate/file",

  mlModel: "/ml/model",

  mlAnalyze: "/ml/analyze",
} as const