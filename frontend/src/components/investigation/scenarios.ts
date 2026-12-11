export const INCIDENT_SCENARIOS = [
  {
    id: "database_failure",
    title: "Database Failure",
    description:
      "Investigate database connectivity failures and cascading service errors.",
    category: "Infrastructure",
    severity: "High",
  },
  {
    id: "payment_failure",
    title: "Payment Failure",
    description:
      "Investigate payment processing failures and dependency errors.",
    category: "External Dependency",
    severity: "High",
  },
  {
    id: "api_timeout",
    title: "API Timeout",
    description:
      "Analyze slow service responses and request timeout failures.",
    category: "Performance",
    severity: "Medium",
  },
  {
    id: "authentication_failure",
    title: "Authentication Failure",
    description:
      "Investigate authentication and authorization-related failures.",
    category: "Security",
    severity: "Medium",
  },
  {
    id: "successful_request",
    title: "Successful Request",
    description:
      "Analyze a healthy request execution without an injected failure.",
    category: "Baseline",
    severity: "Normal",
  },
] as const

export type ScenarioId =
  (typeof INCIDENT_SCENARIOS)[number]["id"]

export type InvestigationMode =
  | "scenario"
  | "manual"
  | "file"