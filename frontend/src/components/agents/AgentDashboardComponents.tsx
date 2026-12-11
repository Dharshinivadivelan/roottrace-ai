import { useMemo, useState } from "react"

import {
  Bot,
  Fingerprint,
  Lightbulb,
  ShieldCheck,
  GitCompare,
  Wrench,
  FileText,
  CheckCircle2,
  XCircle,
  Clock3,
  ArrowRight,
  Activity,
  Search,
  RotateCcw,
  AlertTriangle,
  CircleHelp,
  MinusCircle,
  RefreshCw,
  Repeat2,
  Info,
} from "lucide-react"

import {
  AGENT_DEFINITIONS,
  getAgentPerformance,
  getExecutionStatistics,
  filterAgentExecutions,
  getExecutionIterations,
  formatAgentName,
  formatAgentLabel,
  formatDuration,
  formatExecutionTime,
  getStopReasonDescription,
  type AgentAnalysis,
  type AgentExecution,
  type ExecutionFilter,
} from "./agent-utils"

const AGENT_ICONS = {
  evidence_agent: Fingerprint,
  hypothesis_agent: Lightbulb,
  verification_agent: ShieldCheck,
  contradiction_agent: GitCompare,
  remediation_agent: Wrench,
  report_agent: FileText,
}

function AgentStatusBadge({
  status,
}: {
  status: string
}) {
  const configuration =
    status === "SUCCESS"
      ? {
          icon: CheckCircle2,
          style:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
        }
      : status === "FAILED"
        ? {
            icon: XCircle,
            style:
              "border-rose-500/20 bg-rose-500/10 text-rose-400",
          }
        : status === "SKIPPED"
          ? {
              icon: MinusCircle,
              style:
                "border-amber-500/20 bg-amber-500/10 text-amber-400",
            }
          : {
              icon: CircleHelp,
              style:
                "border-slate-700 bg-slate-800 text-slate-400",
            }

  const Icon = configuration.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${configuration.style}`}
    >
      <Icon className="h-3.5 w-3.5" />

      {formatAgentLabel(status)}
    </span>
  )
}

function DataMetric({
  label,
  value,
  tone = "default",
}: {
  label: string
  value: string | number
  tone?: "default" | "success" | "danger" | "warning"
}) {
  const color =
    tone === "success"
      ? "text-emerald-400"
      : tone === "danger"
        ? "text-rose-400"
        : tone === "warning"
          ? "text-amber-400"
          : "text-slate-100"

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
      <p className="text-xs text-slate-400">
        {label}
      </p>

      <p
        className={`mt-3 break-words text-xl font-bold tabular-nums ${color}`}
      >
        {value}
      </p>
    </div>
  )
}

/* =====================================================
   1. MULTI-AGENT PIPELINE
===================================================== */

export function AgentPipeline({
  executions,
}: {
  executions: AgentExecution[]
}) {
  const performance =
    getAgentPerformance(executions)

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
        <Bot className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          The investigation pipeline consists of
          four iterative investigation agents
          followed by two finalization agents.
          Status badges represent recorded
          executions, not live agent activity.
        </p>
      </div>

      {(
        ["INVESTIGATION", "FINALIZATION"] as const
      ).map((stage) => {
        const agents = AGENT_DEFINITIONS.filter(
          (agent) => agent.stage === stage,
        )

        return (
          <div key={stage}>
            <div className="mb-4 flex items-center gap-2">
              {stage === "INVESTIGATION" ? (
                <Repeat2 className="h-4 w-4 text-indigo-400" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              )}

              <h3 className="text-sm font-semibold text-slate-200">
                {stage === "INVESTIGATION"
                  ? "Iterative Investigation Pipeline"
                  : "Finalization Pipeline"}
              </h3>
            </div>

            <div
              className={`grid gap-4 ${
                stage === "INVESTIGATION"
                  ? "sm:grid-cols-2 xl:grid-cols-4"
                  : "sm:grid-cols-2"
              }`}
            >
              {agents.map((agent, index) => {
                const statistics =
                  performance.find(
                    (item) =>
                      item.agentName === agent.id,
                  )

                const Icon =
                  AGENT_ICONS[
                    agent.id as keyof typeof AGENT_ICONS
                  ] ?? Bot

                return (
                  <div
                    key={agent.id}
                    className="relative rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10">
                        <Icon className="h-5 w-5 text-indigo-400" />
                      </div>

                      <span className="text-xs text-slate-500">
                        Step {index + 1}
                      </span>
                    </div>

                    <h4 className="mt-4 text-sm font-semibold text-slate-100">
                      {agent.name}
                    </h4>

                    <p className="mt-2 min-h-10 text-xs leading-relaxed text-slate-400">
                      {agent.description}
                    </p>

                    <div className="mt-4">
                      <AgentStatusBadge
                        status={
                          statistics?.latestStatus ??
                          "NOT_EXECUTED"
                        }
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3">
                      <div>
                        <p className="text-[10px] text-slate-500">
                          Executions
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-200">
                          {statistics?.totalExecutions ?? 0}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] text-slate-500">
                          Avg. Duration
                        </p>

                        <p className="mt-1 text-sm font-semibold text-indigo-400">
                          {formatDuration(
                            statistics?.averageDurationMs ??
                              null,
                          )}
                        </p>
                      </div>
                    </div>

                    {index < agents.length - 1 && (
                      <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 rounded-full bg-slate-900 text-indigo-400 xl:block" />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      <p className="text-xs text-slate-500">
        Each agent displays its latest recorded
        execution status. Earlier failures and
        retries remain visible in the execution
        history.
      </p>
    </div>
  )
}

/* =====================================================
   2. EXECUTION TIMELINE
===================================================== */

const PAGE_SIZE = 10

const STATUS_OPTIONS: ExecutionFilter[] = [
  "ALL",
  "SUCCESS",
  "FAILED",
  "SKIPPED",
  "UNKNOWN",
]

export function AgentExecutionTimeline({
  executions,
}: {
  executions: AgentExecution[]
}) {
  const [search, setSearch] = useState("")
  const [status, setStatus] =
    useState<ExecutionFilter>("ALL")
  const [agent, setAgent] = useState("ALL")
  const [iteration, setIteration] =
    useState<number | null>(null)
  const [page, setPage] = useState(1)

  const agentNames = [
    ...new Set(
      executions.map((item) => item.agentName),
    ),
  ]

  const iterations =
    getExecutionIterations(executions)

  const filtered = useMemo(
    () =>
      filterAgentExecutions(
        executions,
        status,
        agent,
        iteration,
        search,
      ),
    [executions, status, agent, iteration, search],
  )

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE),
  )

  const currentPage = Math.min(page, totalPages)

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const inputStyle =
    "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"

  function resetFilters() {
    setSearch("")
    setStatus("ALL")
    setAgent("ALL")
    setIteration(null)
    setPage(1)
  }

  return (
    <div className="space-y-5">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

        <input
          type="search"
          aria-label="Search agent executions"
          placeholder="Search agent, execution ID or message..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          className={`${inputStyle} pl-10`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <select
          aria-label="Execution status"
          value={status}
          onChange={(event) => {
            setStatus(
              event.target.value as ExecutionFilter,
            )
            setPage(1)
          }}
          className={inputStyle}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option === "ALL"
                ? "All Statuses"
                : formatAgentLabel(option)}
            </option>
          ))}
        </select>

        <select
          aria-label="Agent name"
          value={agent}
          onChange={(event) => {
            setAgent(event.target.value)
            setPage(1)
          }}
          className={inputStyle}
        >
          <option value="ALL">All Agents</option>

          {agentNames.map((name) => (
            <option key={name} value={name}>
              {formatAgentName(name)}
            </option>
          ))}
        </select>

        <select
          aria-label="Investigation iteration"
          value={iteration ?? "ALL"}
          onChange={(event) => {
            setIteration(
              event.target.value === "ALL"
                ? null
                : Number(event.target.value),
            )
            setPage(1)
          }}
          className={inputStyle}
        >
          <option value="ALL">
            All Iterations
          </option>

          {iterations.map((number) => (
            <option key={number} value={number}>
              Iteration {number}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Showing {filtered.length} of{" "}
          {executions.length} executions
        </p>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
          <Activity className="mx-auto mb-3 h-9 w-9 text-slate-500" />

          <p className="text-sm text-slate-400">
            No matching agent executions.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((execution, index) => (
            <div
              key={execution.executionId}
              className="flex items-start gap-4"
            >
              <div className="flex flex-col items-center">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10 text-xs font-semibold text-indigo-400">
                  {(currentPage - 1) * PAGE_SIZE +
                    index +
                    1}
                </div>

                <div className="mt-2 h-12 w-px bg-slate-800" />
              </div>

              <div className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-100">
                    {formatAgentName(
                      execution.agentName,
                    )}
                  </h3>

                  <AgentStatusBadge
                    status={execution.status}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
                  <span>
                    Iteration:{" "}
                    {execution.iteration ?? "N/A"}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Clock3 className="h-3.5 w-3.5 text-indigo-400" />

                    {formatDuration(
                      execution.durationMs,
                    )}
                  </span>
                </div>

                {execution.message && (
                  <p className="mt-3 break-words text-xs leading-relaxed text-slate-400">
                    {execution.message}
                  </p>
                )}

                {execution.error && (
                  <div className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
                    <p className="break-words text-xs text-rose-400">
                      {execution.error}
                    </p>
                  </div>
                )}

                <details className="mt-4 border-t border-slate-800 pt-3">
                  <summary className="cursor-pointer text-xs text-indigo-400">
                    Execution details
                  </summary>

                  <div className="mt-3 space-y-2 break-all text-xs text-slate-400">
                    <p>
                      ID: {execution.executionId}
                    </p>

                    <p>
                      Started (UTC):{" "}
                      {formatExecutionTime(
                        execution.startedAt,
                      )}
                    </p>

                    <p>
                      Completed (UTC):{" "}
                      {formatExecutionTime(
                        execution.completedAt,
                      )}
                    </p>
                  </div>
                </details>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() =>
              setPage(currentPage - 1)
            }
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-xs text-slate-400">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() =>
              setPage(currentPage + 1)
            }
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

/* =====================================================
   3. INVESTIGATION ITERATION HISTORY
===================================================== */

function formatReportedValue(
  value: unknown,
): string {
  if (value === null || value === undefined) {
    return "N/A"
  }

  if (typeof value === "string") {
    return value
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value)
  }

  try {
    return JSON.stringify(value, null, 2) ?? "N/A"
  } catch {
    return "Unavailable"
  }
}

export function AgentIterationHistory({
  analysis,
}: {
  analysis: AgentAnalysis
}) {
  const completed =
    analysis.iterationsCompleted

  const maximum =
    analysis.maxIterations

  const progress =
    completed !== null &&
    maximum !== null &&
    maximum > 0
      ? Math.min(
          100,
          (completed / maximum) * 100,
        )
      : null

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <DataMetric
          label="Completed Iterations"
          value={completed ?? "N/A"}
        />

        <DataMetric
          label="Maximum Iterations"
          value={maximum ?? "N/A"}
        />
      </div>

      {progress !== null && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Iteration Budget Used</span>

            <span>
              {progress.toFixed(0)}%
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-500"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>

          <p className="mt-3 text-xs text-slate-500">
            This represents the configured iteration
            budget, not live investigation progress.
          </p>
        </div>
      )}

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

          <div>
            <p className="text-xs text-slate-400">
              Investigation Stop Reason
            </p>

            <h3 className="mt-2 text-sm font-semibold text-amber-400">
              {analysis.stopReason
                ? formatAgentLabel(
                    analysis.stopReason,
                  )
                : "Unavailable"}
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {getStopReasonDescription(
                analysis.stopReason,
              )}
            </p>
          </div>
        </div>
      </div>

      {analysis.iterations.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500">
          No iteration history was provided.
        </p>
      ) : (
        analysis.iterations.map((iteration) => (
          <details
            key={iteration.iteration}
            className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
          >
            <summary className="cursor-pointer text-sm font-semibold text-slate-200">
              Iteration {iteration.iteration}
              <span className="ml-3 text-xs font-normal text-slate-500">
                {iteration.agentResults.length} agent results
              </span>
            </summary>

            <div className="mt-4 space-y-3">
              {iteration.evaluation ? (
                Object.entries(
                  iteration.evaluation,
                ).map(([key, value]) => (
                  <div
                    key={key}
                    className="rounded-lg bg-slate-900 p-3"
                  >
                    <p className="text-xs text-slate-500">
                      {formatAgentLabel(key)}
                    </p>

                    <pre className="mt-2 whitespace-pre-wrap break-all font-sans text-xs text-slate-300">
                      {formatReportedValue(value)}
                    </pre>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">
                  No evaluation data provided.
                </p>
              )}

              <details className="rounded-lg border border-slate-800 p-3">
                <summary className="cursor-pointer text-xs text-indigo-400">
                  View reported agent results
                </summary>

                <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-400">
                  {formatReportedValue(
                    iteration.agentResults,
                  )}
                </pre>
              </details>
            </div>
          </details>
        ))
      )}

      <details className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-200">
          Finalization History
          <span className="ml-3 text-xs font-normal text-slate-500">
            {analysis.finalizationHistory.length} records
          </span>
        </summary>

        <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-400">
          {formatReportedValue(
            analysis.finalizationHistory,
          )}
        </pre>
      </details>
    </div>
  )
}

/* =====================================================
   4. AGENT PERFORMANCE ANALYTICS
===================================================== */

export function AgentPerformanceAnalytics({
  executions,
}: {
  executions: AgentExecution[]
}) {
  const statistics =
    getExecutionStatistics(executions)

  const performance =
    getAgentPerformance(executions)

  const maximumDuration = Math.max(
    0,
    ...performance.map(
      (item) => item.averageDurationMs ?? 0,
    ),
  )

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DataMetric
          label="Total Executions"
          value={statistics.totalExecutions}
        />

        <DataMetric
          label="Successful"
          value={statistics.successfulExecutions}
          tone="success"
        />

        <DataMetric
          label="Failed"
          value={statistics.failedExecutions}
          tone="danger"
        />

        <DataMetric
          label="Skipped"
          value={statistics.skippedExecutions}
          tone="warning"
        />

        <DataMetric
          label="Execution Success Rate"
          value={
            statistics.successRate !== null
              ? `${statistics.successRate.toFixed(2)}%`
              : "N/A"
          }
          tone="success"
        />

        <DataMetric
          label="Average Execution Time"
          value={formatDuration(
            statistics.averageDurationMs,
          )}
        />

        <DataMetric
          label="Recorded Agent Duration"
          value={formatDuration(
            statistics.totalDurationMs,
          )}
        />

        <DataMetric
          label="Unique Agents Executed"
          value={statistics.uniqueAgents}
        />
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <h3 className="mb-5 text-sm font-semibold text-slate-200">
          Average Execution Duration by Agent
        </h3>

        <div className="space-y-5">
          {performance.map((item) => {
            const width =
              maximumDuration > 0 &&
              item.averageDurationMs !== null
                ? (
                    item.averageDurationMs /
                    maximumDuration
                  ) * 100
                : 0

            return (
              <div key={item.agentName}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300">
                    {item.displayName}
                  </span>

                  <span className="font-semibold tabular-nums text-indigo-400">
                    {formatDuration(
                      item.averageDurationMs,
                    )}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{
                      width: `${width}%`,
                    }}
                  />
                </div>

                <p className="mt-2 text-[11px] text-slate-500">
                  {item.totalExecutions} executions
                  {" · "}
                  {item.successfulExecutions} successful
                  {" · "}
                  {item.failedExecutions} failed
                  {" · "}
                  {item.skippedExecutions} skipped
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {statistics.slowestExecution && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

          <div>
            <p className="text-xs text-slate-400">
              Slowest Recorded Execution
            </p>

            <p className="mt-2 text-sm font-semibold text-amber-400">
              {formatAgentName(
                statistics.slowestExecution.agentName,
              )}
              {" — "}
              {formatDuration(
                statistics.slowestExecution.durationMs,
              )}
            </p>
          </div>
        </div>
      )}

      <div className="rounded-lg bg-slate-800/40 p-3 text-xs leading-relaxed text-slate-400">
        Success rate is calculated from successful
        and failed execution records, excluding
        skipped and unknown statuses.
        Unknown records: {statistics.unknownExecutions}.
        Execution success does not establish
        investigation accuracy.
        Summed agent duration is not necessarily
        equal to overall wall-clock processing time.
      </div>
    </div>
  )
}

/* =====================================================
   5. FAILURE RECOVERY AND RETRY MONITORING
===================================================== */

export function AgentRecoveryPanel({
  analysis,
}: {
  analysis: AgentAnalysis
}) {
  const recovery = analysis.recovery

  if (!recovery) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
        <RefreshCw className="mx-auto mb-3 h-9 w-9 text-slate-500" />

        <p className="text-sm text-slate-400">
          No recovery information was provided.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <DataMetric
          label="Agent Invocations"
          value={recovery.totalInvocations ?? "N/A"}
        />

        <DataMetric
          label="Total Attempts"
          value={recovery.totalAttempts ?? "N/A"}
        />

        <DataMetric
          label="Retries"
          value={recovery.totalRetries ?? "N/A"}
          tone="warning"
        />

        <DataMetric
          label="Recovered Invocations"
          value={recovery.recoveredInvocations ?? "N/A"}
          tone="success"
        />

        <DataMetric
          label="Unresolved Agent Failures"
          value={recovery.unresolvedFailures ?? "N/A"}
          tone="danger"
        />
      </div>

      {recovery.unresolvedFailures !== null &&
        recovery.unresolvedFailures > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />

            <div>
              <h3 className="text-sm font-semibold text-rose-400">
                Unresolved Agent Failures
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Some agent invocations did not
                recover successfully. Investigation
                results may be incomplete.
              </p>
            </div>
          </div>
        )}

      {recovery.unresolvedFailures === 0 &&
        recovery.totalInvocations !== null &&
        recovery.totalInvocations > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />

            <div>
              <h3 className="text-sm font-semibold text-emerald-400">
                No Unresolved Agent Failures
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                The backend reported no remaining
                unresolved agent failures.
              </p>
            </div>
          </div>
        )}

      <p className="text-xs leading-relaxed text-slate-500">
        Recovery metrics are reported by the
        backend failure-handling system.
        Agent invocations, retry attempts and
        execution records are distinct measurements.
      </p>
    </div>
  )
}

/* =====================================================
   6. RELIABILITY AND EVIDENCE GROUNDING
===================================================== */

export function AgentReliabilityPanel({
  analysis,
}: {
  analysis: AgentAnalysis
}) {
  if (!analysis.reliability) {
    return (
      <p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">
        No reliability analysis was provided.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {Object.entries(
        analysis.reliability,
      ).map(([section, value]) => (
        <details
          key={section}
          className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
        >
          <summary className="cursor-pointer text-sm font-semibold text-slate-200">
            {formatAgentLabel(section)}
          </summary>

          {typeof value === "object" &&
          value !== null &&
          !Array.isArray(value) ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {Object.entries(value).map(
                ([key, field]) => (
                  <div
                    key={key}
                    className="rounded-lg border border-slate-800 bg-slate-900 p-3"
                  >
                    <p className="text-xs text-slate-500">
                      {formatAgentLabel(key)}
                    </p>

                    <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all font-sans text-sm text-slate-300">
                      {formatReportedValue(field)}
                    </pre>
                  </div>
                ),
              )}
            </div>
          ) : (
            <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-400">
              {formatReportedValue(value)}
            </pre>
          )}
        </details>
      ))}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          Reliability indicators describe backend
          evaluation and evidence-grounding checks.
          They do not guarantee factual correctness,
          confirmed causality or hallucination-free
          AI output. Recommended operational actions
          require human verification.
        </p>
      </div>
    </div>
  )
}