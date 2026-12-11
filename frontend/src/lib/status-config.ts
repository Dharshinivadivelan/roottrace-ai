export type StatusTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "ai"

export interface StatusConfig {
  label: string
  tone: StatusTone
}

export const STATUS_CONFIG: Record<string, StatusConfig> = {
  HEALTHY: {
    label: "Healthy",
    tone: "success",
  },

  FAILURE_DETECTED: {
    label: "Failure Detected",
    tone: "danger",
  },

  WARNING_DETECTED: {
    label: "Warning Detected",
    tone: "warning",
  },

  ANOMALIES_DETECTED: {
    label: "Anomalies Detected",
    tone: "warning",
  },

  NO_ANOMALIES_DETECTED: {
    label: "No Anomalies Detected",
    tone: "success",
  },

  ANOMALOUS: {
    label: "Anomalous",
    tone: "warning",
  },

  NORMAL: {
    label: "Normal",
    tone: "success",
  },

  COMPLETED: {
    label: "Completed",
    tone: "success",
  },

  RUNNING: {
    label: "Running",
    tone: "info",
  },

  PENDING: {
    label: "Pending",
    tone: "neutral",
  },

  PARTIAL: {
    label: "Partial Investigation",
    tone: "warning",
  },

  PARTIAL_SUCCESS: {
    label: "Partial Success",
    tone: "warning",
  },

  FAILED: {
    label: "Failed",
    tone: "danger",
  },

  SUCCESS: {
    label: "Success",
    tone: "success",
  },

  SKIPPED: {
    label: "Skipped",
    tone: "neutral",
  },

  PROPOSED: {
    label: "Proposed",
    tone: "ai",
  },

  SUPPORTED: {
    label: "Evidence Supported",
    tone: "info",
  },

  CONTRADICTED: {
    label: "Contradicted",
    tone: "danger",
  },

  INSUFFICIENT_EVIDENCE: {
    label: "Insufficient Evidence",
    tone: "warning",
  },

  INSUFFICIENT_DATA: {
    label: "Insufficient Data",
    tone: "warning",
  },

  INCOMPLETE_DATA: {
    label: "Incomplete Data",
    tone: "warning",
  },

  MODEL_UNAVAILABLE: {
    label: "ML Model Unavailable",
    tone: "warning",
  },

  ML_ANALYSIS_INCOMPLETE: {
    label: "ML Analysis Incomplete",
    tone: "warning",
  },

  NO_DATA: {
    label: "No Data",
    tone: "neutral",
  },

  INGESTION_FAILED: {
    label: "Ingestion Failed",
    tone: "danger",
  },

  INVESTIGATION_FAILED: {
    label: "Investigation Failed",
    tone: "danger",
  },

  UNKNOWN: {
    label: "Unknown",
    tone: "neutral",
  },
}

export function getStatusConfig(
  status: string | null | undefined,
): StatusConfig {
  const normalized = status?.trim().toUpperCase() || "UNKNOWN"

  if (Object.hasOwn(STATUS_CONFIG, normalized)) {
    return STATUS_CONFIG[normalized]
  }

  return {
    label: normalized.replaceAll("_", " "),
    tone: "neutral",
  }
}