export type AgentStatus =
  | "SUCCESS"
  | "FAILED"
  | "SKIPPED"
  | "UNKNOWN"

export interface AgentDefinition {
  id: string
  name: string
  description: string
  stage: "INVESTIGATION" | "FINALIZATION"
}

export const AGENT_DEFINITIONS: AgentDefinition[] = [
  {
    id: "evidence_agent",
    name: "Evidence Agent",
    description:
      "Collects and organizes incident evidence.",
    stage: "INVESTIGATION",
  },
  {
    id: "hypothesis_agent",
    name: "Hypothesis Agent",
    description:
      "Generates possible explanations for observed failures.",
    stage: "INVESTIGATION",
  },
  {
    id: "verification_agent",
    name: "Verification Agent",
    description:
      "Evaluates hypotheses against available evidence.",
    stage: "INVESTIGATION",
  },
  {
    id: "contradiction_agent",
    name: "Contradiction Agent",
    description:
      "Identifies conflicting evidence and inconsistencies.",
    stage: "INVESTIGATION",
  },
  {
    id: "remediation_agent",
    name: "Remediation Agent",
    description:
      "Recommends corrective actions for human review.",
    stage: "FINALIZATION",
  },
  {
    id: "report_agent",
    name: "Report Agent",
    description:
      "Produces a structured investigation report.",
    stage: "FINALIZATION",
  },
]

export interface AgentExecution {
  executionId: string
  agentName: string
  iteration: number | null
  status: AgentStatus
  startedAt: string | null
  completedAt: string | null
  durationMs: number | null
  message: string | null
  error: string | null
}

export interface AgentIteration {
  iteration: number
  agentResults: unknown[]
  evaluation: Record<string, unknown> | null
}

export interface RecoverySummary {
  totalInvocations: number | null
  totalAttempts: number | null
  totalRetries: number | null
  recoveredInvocations: number | null
  unresolvedFailures: number | null
}

export interface AgentAnalysis {
  investigationId: string | null
  version: string | null
  status: string
  stopReason: string | null
  iterationsCompleted: number | null
  maxIterations: number | null
  processingTimeMs: number | null
  executions: AgentExecution[]
  iterations: AgentIteration[]
  recovery: RecoverySummary | null
  reliability: Record<string, unknown> | null
  finalizationHistory: unknown[]
}

export interface ExecutionStatistics {
  totalExecutions: number
  successfulExecutions: number
  failedExecutions: number
  skippedExecutions: number
  unknownExecutions: number
  successRate: number | null
  totalDurationMs: number | null
  averageDurationMs: number | null
  uniqueAgents: number
  slowestExecution: AgentExecution | null
}

export interface AgentPerformance {
  agentName: string
  displayName: string
  totalExecutions: number
  successfulExecutions: number
  failedExecutions: number
  skippedExecutions: number
  averageDurationMs: number | null
  totalDurationMs: number | null
  latestStatus: AgentStatus | "NOT_EXECUTED"
}

export type ExecutionFilter =
  | "ALL"
  | AgentStatus

function asRecord(
  value: unknown,
): Record<string, unknown> | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return null
  }

  return value as Record<string, unknown>
}

function asString(
  value: unknown,
): string | null {
  return typeof value === "string" &&
    value.trim().length > 0
    ? value.trim()
    : null
}

function asNumber(
  value: unknown,
): number | null {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? value
    : null
}

function asCount(
  value: unknown,
): number | null {
  const number = asNumber(value)

  return number !== null &&
    Number.isInteger(number) &&
    number >= 0
    ? number
    : null
}

function asDuration(
  value: unknown,
): number | null {
  const duration = asNumber(value)

  return duration !== null &&
    duration >= 0
    ? duration
    : null
}

function asTimestamp(
  value: unknown,
): string | null {
  const timestamp = asString(value)

  return timestamp &&
    Number.isFinite(Date.parse(timestamp))
    ? timestamp
    : null
}

function formatError(
  value: unknown,
): string | null {
  if (typeof value === "string") {
    return asString(value)
  }

  const data = asRecord(value)

  if (!data) {
    return null
  }

  return (
    asString(data.message) ??
    asString(data.detail) ??
    asString(data.error) ??
    "Agent execution error reported."
  )
}

export function normalizeAgentStatus(
  value: unknown,
): AgentStatus {
  switch (value) {
    case "SUCCESS":
    case "FAILED":
    case "SKIPPED":
      return value

    default:
      return "UNKNOWN"
  }
}

export function formatAgentName(
  name: string,
): string {
  const definition = AGENT_DEFINITIONS.find(
    (agent) => agent.id === name,
  )

  if (definition) {
    return definition.name
  }

  return formatAgentLabel(name)
}

export function formatAgentLabel(
  value: string,
): string {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letter) => letter.toUpperCase(),
    )
}

export function transformAgentExecution(
  input: unknown,
): AgentExecution | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const executionId = asString(
    data.execution_id,
  )

  const agentName = asString(
    data.agent_name,
  )

  if (!executionId || !agentName) {
    return null
  }

  return {
    executionId,

    agentName,

    iteration: asCount(data.iteration),

    status: normalizeAgentStatus(
      data.status,
    ),

    startedAt: asTimestamp(
      data.started_at,
    ),

    completedAt: asTimestamp(
      data.completed_at,
    ),

    durationMs: asDuration(
      data.duration_ms,
    ),

    message: asString(data.message),

    error: formatError(data.error),
  }
}

export function transformAgentExecutions(
  input: unknown,
): AgentExecution[] {
  if (!Array.isArray(input)) {
    return []
  }

  const executions = new Map<
    string,
    AgentExecution
  >()

  for (const item of input) {
    const execution =
      transformAgentExecution(item)

    if (
      execution &&
      !executions.has(
        execution.executionId,
      )
    ) {
      executions.set(
        execution.executionId,
        execution,
      )
    }
  }

  return [...executions.values()]
}

export function transformAgentIterations(
  input: unknown,
): AgentIteration[] {
  if (!Array.isArray(input)) {
    return []
  }

  const iterations = new Map<
    number,
    AgentIteration
  >()

  for (const item of input) {
    const data = asRecord(item)

    if (!data) {
      continue
    }

    const iteration = asCount(
      data.iteration,
    )

    if (
      iteration === null ||
      iteration < 1 ||
      iterations.has(iteration)
    ) {
      continue
    }

    iterations.set(iteration, {
      iteration,

      agentResults: Array.isArray(
        data.agent_results,
      )
        ? data.agent_results
        : [],

      evaluation: asRecord(
        data.evaluation,
      ),
    })
  }

  return [...iterations.values()].sort(
    (first, second) =>
      first.iteration - second.iteration,
  )
}

export function transformRecoverySummary(
  input: unknown,
): RecoverySummary | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  return {
    totalInvocations: asCount(
      data.total_agent_invocations,
    ),

    totalAttempts: asCount(
      data.total_attempts,
    ),

    totalRetries: asCount(
      data.total_retries,
    ),

    recoveredInvocations: asCount(
      data.recovered_invocations,
    ),

    unresolvedFailures: asCount(
      data.unresolved_agent_failures,
    ),
  }
}

export function extractAgentAnalysis(
  input: unknown,
): AgentAnalysis | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  return {
    investigationId: asString(
      data.investigation_id,
    ),

    version: asString(
      data.agent_system_version,
    ),

    status:
      asString(data.status) ??
      "UNKNOWN",

    stopReason: asString(
      data.stop_reason,
    ),

    iterationsCompleted: asCount(
      data.iterations_completed,
    ),

    maxIterations: asCount(
      data.max_iterations,
    ),

    processingTimeMs: asDuration(
      data.agent_processing_time_ms,
    ),

    executions: transformAgentExecutions(
      asRecord(data.state)?.execution_history ??
        data.execution_history,
    ),

    iterations: transformAgentIterations(
      data.iteration_history,
    ),

    recovery: transformRecoverySummary(
      data.recovery_summary,
    ),

    reliability: asRecord(
      data.reliability,
    ),

    finalizationHistory: Array.isArray(
      data.finalization_history,
    )
      ? data.finalization_history
      : [],
  }
}

export function getExecutionStatistics(
  executions: AgentExecution[],
): ExecutionStatistics {
  const successful = executions.filter(
    (item) => item.status === "SUCCESS",
  ).length

  const failed = executions.filter(
    (item) => item.status === "FAILED",
  ).length

  const skipped = executions.filter(
    (item) => item.status === "SKIPPED",
  ).length

  const unknown = executions.filter(
    (item) => item.status === "UNKNOWN",
  ).length

  const measuredExecutions =
    executions.filter(
      (
        item,
      ): item is AgentExecution & {
        durationMs: number
      } => item.durationMs !== null,
    )

  const totalDuration =
    measuredExecutions.reduce(
      (total, item) =>
        total + item.durationMs,
      0,
    )

  const slowestExecution =
    measuredExecutions.length > 0
      ? measuredExecutions.reduce(
          (slowest, current) =>
            current.durationMs >
            slowest.durationMs
              ? current
              : slowest,
        )
      : null

  return {
    totalExecutions: executions.length,

    successfulExecutions: successful,

    failedExecutions: failed,

    skippedExecutions: skipped,

    unknownExecutions: unknown,

    successRate:
      successful + failed > 0
        ? (
            successful /
            (successful + failed)
          ) * 100
        : null,

    totalDurationMs:
      measuredExecutions.length > 0
        ? totalDuration
        : null,

    averageDurationMs:
      measuredExecutions.length > 0
        ? totalDuration /
          measuredExecutions.length
        : null,

    uniqueAgents: new Set(
      executions.map(
        (item) => item.agentName,
      ),
    ).size,

    slowestExecution,
  }
}

export function getAgentPerformance(
  executions: AgentExecution[],
): AgentPerformance[] {
  const agentNames = [
    ...new Set([
      ...AGENT_DEFINITIONS.map(
        (agent) => agent.id,
      ),
      ...executions.map(
        (item) => item.agentName,
      ),
    ]),
  ]

  return agentNames.map((agentName) => {
    const agentExecutions =
      executions.filter(
        (item) =>
          item.agentName === agentName,
      )

    const statistics =
      getExecutionStatistics(
        agentExecutions,
      )

    const latestExecution =
      agentExecutions[
        agentExecutions.length - 1
      ]

    return {
      agentName,

      displayName:
        formatAgentName(agentName),

      totalExecutions:
        statistics.totalExecutions,

      successfulExecutions:
        statistics.successfulExecutions,

      failedExecutions:
        statistics.failedExecutions,

      skippedExecutions:
        statistics.skippedExecutions,

      averageDurationMs:
        statistics.averageDurationMs,

      totalDurationMs:
        statistics.totalDurationMs,

      latestStatus:
        latestExecution?.status ??
        "NOT_EXECUTED",
    }
  })
}

export function filterAgentExecutions(
  executions: AgentExecution[],
  status: ExecutionFilter = "ALL",
  agentName = "ALL",
  iteration: number | null = null,
  search = "",
): AgentExecution[] {
  const query =
    search.trim().toLowerCase()

  return executions.filter((item) => {
    const matchesStatus =
      status === "ALL" ||
      item.status === status

    const matchesAgent =
      agentName === "ALL" ||
      item.agentName === agentName

    const matchesIteration =
      iteration === null ||
      item.iteration === iteration

    const searchableText = [
      item.executionId,
      item.agentName,
      formatAgentName(item.agentName),
      item.message ?? "",
      item.error ?? "",
    ]
      .join(" ")
      .toLowerCase()

    const matchesSearch =
      !query ||
      searchableText.includes(query)

    return (
      matchesStatus &&
      matchesAgent &&
      matchesIteration &&
      matchesSearch
    )
  })
}

export function getExecutionIterations(
  executions: AgentExecution[],
): number[] {
  return [
    ...new Set(
      executions
        .map((item) => item.iteration)
        .filter(
          (value): value is number =>
            value !== null,
        ),
    ),
  ].sort(
    (first, second) => first - second,
  )
}

export function formatDuration(
  duration: number | null,
): string {
  if (
    duration === null ||
    !Number.isFinite(duration) ||
    duration < 0
  ) {
    return "N/A"
  }

  if (duration >= 1000) {
    return `${(
      duration / 1000
    ).toFixed(2)} s`
  }

  return `${duration.toFixed(2)} ms`
}

export function formatExecutionTime(
  timestamp: string | null,
): string {
  if (!timestamp) {
    return "N/A"
  }

  const date = new Date(timestamp)

  if (!Number.isFinite(date.getTime())) {
    return "N/A"
  }

  return date.toISOString()
}

export function getStopReasonDescription(
  reason: string | null,
): string {
  switch (reason) {
    case "NO_UNRESOLVED_HYPOTHESES":
      return (
        "The investigation stopped because " +
        "no unresolved hypotheses remained."
      )

    case "MAX_ITERATIONS_REACHED":
      return (
        "The configured maximum number of " +
        "investigation iterations was reached."
      )

    case "NO_NEW_PROGRESS":
      return (
        "The investigation stopped because " +
        "another iteration produced no " +
        "meaningful progress."
      )

    case "INVESTIGATION_NOT_ACTIVE":
      return (
        "The investigation was no longer " +
        "in an active execution state."
      )

    default:
      return reason
        ? `Backend stop reason: ${formatAgentLabel(reason)}.`
        : "No investigation stop reason was provided."
  }
}

export function getRecoveryRate(
  recovery: RecoverySummary | null,
): number | null {
  if (
    !recovery ||
    recovery.recoveredInvocations === null ||
    recovery.unresolvedFailures === null
  ) {
    return null
  }

  const affectedInvocations =
    recovery.recoveredInvocations +
    recovery.unresolvedFailures

  if (affectedInvocations === 0) {
    return null
  }

  return (
    recovery.recoveredInvocations /
    affectedInvocations
  ) * 100
}
