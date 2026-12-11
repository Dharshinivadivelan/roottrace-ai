export const ROUTES = {
  overview: "/",
  investigation: "/investigation",
  logs: "/logs",
  traces: "/traces",
  serviceGraph: "/service-graph",
  rootCause: "/root-cause",
  anomalies: "/anomalies",
  agents: "/agents",
  evidence: "/evidence",
  hypotheses: "/hypotheses",
  remediation: "/remediation",
  reports: "/reports",
  settings: "/settings",
} as const

export type ApplicationRoute =
  (typeof ROUTES)[keyof typeof ROUTES]