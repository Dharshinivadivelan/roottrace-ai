import { useMemo, useState } from "react"

import {
  Route,
  Clock,
  Network,
  AlertTriangle,
  ShieldCheck,
  Search,
  ArrowDown,
  Activity,
} from "lucide-react"

import {
  PageHeader,
  MetricCard,
  SectionCard,
  StatusBadge,
  EmptyState,
  InvestigationRequired,
  LoadingState,
} from "@/components/shared"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import {
  extractLogs,
} from "@/components/logs/log-utils"

import type {
  ExplorerLog,
} from "@/components/logs/log-utils"

interface TraceRecord {
  trace_id: string
  duration_ms: number
  total_logs: number
  services: string[]
  service_count: number
  info_count: number
  warning_count: number
  error_count: number
  status: string
}

function extractTraces(
  analysis: unknown,
): TraceRecord[] {
  if (
    typeof analysis !== "object" ||
    analysis === null
  ) {
    return []
  }

  const data = analysis as Record<string, unknown>

  const traces: TraceRecord[] = []

  const seen = new Set<string>()

  for (const key of [
    "failed_traces",
    "warning_traces",
    "healthy_traces",
  ]) {
    const collection = data[key]

    if (!Array.isArray(collection)) {
      continue
    }

    for (const item of collection) {
      if (
        !item ||
        typeof item.trace_id !== "string" ||
        typeof item.duration_ms !== "number" ||
        !Number.isFinite(item.duration_ms) ||
        typeof item.total_logs !== "number" ||
        typeof item.service_count !== "number" ||
        typeof item.info_count !== "number" ||
        typeof item.warning_count !== "number" ||
        typeof item.error_count !== "number" ||
        typeof item.status !== "string" ||
        !Array.isArray(item.services) ||
        !item.services.every(
          (service: unknown) =>
            typeof service === "string",
        )
      ) {
        continue
      }

      if (!seen.has(item.trace_id)) {
        seen.add(item.trace_id)
        traces.push(item as TraceRecord)
      }
    }
  }

  return traces
}

const EMPTY_LOGS: ExplorerLog[] = []

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-indigo-500"

export default function TraceExplorerPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  const runStatus = useInvestigationStore(
    (state) => state.runStatus,
  )

  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("ALL")

  const [selectedTraceId, setSelectedTraceId] =
    useState<string | null>(null)

  const traces = useMemo(
    () =>
      extractTraces(
        result?.investigation.trace_analysis,
      ),
    [result],
  )

  const rawLogs = useMemo(
    () => extractLogs(result?.investigation),
    [result],
  )

  const logs = rawLogs ?? EMPTY_LOGS

  const filteredTraces = useMemo(() => {
    const query = search.trim().toLowerCase()

    return traces.filter((trace) => {
      const matchesStatus =
        status === "ALL" ||
        trace.status === status

      const matchesSearch =
        !query ||
        trace.trace_id.toLowerCase().includes(query) ||
        trace.services.some((service) =>
          service.toLowerCase().includes(query),
        )

      return matchesStatus && matchesSearch
    })
  }, [traces, search, status])

  const selectedTrace =
    filteredTraces.find(
      (trace) => trace.trace_id === selectedTraceId,
    ) ??
    filteredTraces[0] ??
    null

  const traceLogs = useMemo(
    () =>
      logs
        .filter(
          (log) =>
            log.trace_id === selectedTrace?.trace_id,
        )
        .sort(
          (first, second) =>
            Date.parse(first.timestamp) -
            Date.parse(second.timestamp),
        ),
    [logs, selectedTrace],
  )

  const firstError = traceLogs.find(
    (log) => log.level.toUpperCase() === "ERROR",
  )

  const firstTimestamp =
    traceLogs.length > 0
      ? Date.parse(traceLogs[0].timestamp)
      : 0

  const failedCount = traces.filter(
    (trace) => trace.status === "FAILED",
  ).length

  const warningCount = traces.filter(
    (trace) => trace.status === "WARNING",
  ).length

  const healthyCount = traces.filter(
    (trace) => trace.status === "HEALTHY",
  ).length

  const header = (
    <PageHeader
      title="Trace Explorer"
      description="Reconstruct distributed request execution and inspect chronological failure events."
      icon={Route}
    />
  )

  if (runStatus === "running") {
    return (
      <div className="space-y-6">
        {header}

        <LoadingState
          title="Investigation in Progress"
          description="Trace analysis will be available when the investigation completes."
        />
      </div>
    )
  }

  if (!result) {
    return (
      <div className="space-y-6">
        {header}

        <InvestigationRequired
          description="Run an investigation to explore correlated application traces."
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {header}

      {runStatus !== "success" && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">
          Displaying traces from the retained investigation.
        </div>
      )}

      {/* Trace Metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          title="Total Traces"
          value={traces.length}
          icon={Route}
          tone="info"
        />

        <MetricCard
          title="Failed Traces"
          value={failedCount}
          icon={AlertTriangle}
          tone="danger"
        />

        <MetricCard
          title="Warning Traces"
          value={warningCount}
          icon={Activity}
          tone="warning"
        />

        <MetricCard
          title="Healthy Traces"
          value={healthyCount}
          icon={ShieldCheck}
          tone="success"
        />

      </div>

      {/* Trace Filters */}

      <SectionCard
        title="Trace Search"
        description="Filter traces by identifier, service or execution status."
        icon={Search}
      >
        <div className="grid gap-4 md:grid-cols-3">

          <div className="md:col-span-2">

            <input
              type="search"
              aria-label="Search traces"
              placeholder="Search trace ID or service..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className={inputClass}
            />

          </div>

          <select
            aria-label="Trace status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
            className={inputClass}
          >
            <option value="ALL">All Statuses</option>
            <option value="FAILED">Failed</option>
            <option value="WARNING">Warning</option>
            <option value="HEALTHY">Healthy</option>
          </select>

        </div>
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">

        {/* Trace List */}

        <SectionCard
          title="Correlated Traces"
          description={`${filteredTraces.length} matching traces`}
          icon={Route}
        >
          {filteredTraces.length === 0 ? (
            <EmptyState
              title="No Matching Traces"
              description="No correlated traces match the selected filters."
              icon={Search}
            />
          ) : (
            <div className="max-h-[650px] space-y-3 overflow-y-auto pr-1">

              {filteredTraces.map((trace) => (
                <button
                  type="button"
                  key={trace.trace_id}
                  aria-pressed={
                    selectedTrace?.trace_id === trace.trace_id
                  }
                  onClick={() =>
                    setSelectedTraceId(trace.trace_id)
                  }
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    selectedTrace?.trace_id === trace.trace_id
                      ? "border-indigo-500/60 bg-indigo-500/10"
                      : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
                  }`}
                >

                  <div className="flex items-center justify-between gap-2">

                    <StatusBadge status={trace.status} />

                    <span className="text-xs text-slate-400">
                      {trace.duration_ms.toFixed(1)} ms
                    </span>

                  </div>

                  <p className="mt-3 break-all font-mono text-xs text-slate-300">
                    {trace.trace_id}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">

                    <span>
                      {trace.total_logs} logs
                    </span>

                    <span>
                      {trace.service_count} services
                    </span>

                    <span className="text-red-400">
                      {trace.error_count} errors
                    </span>

                  </div>

                </button>
              ))}

            </div>
          )}
        </SectionCard>

        {/* Selected Trace */}

        <div className="min-w-0 space-y-6">

          {selectedTrace ? (
            <>

              <SectionCard
                title="Trace Details"
                description="Execution summary for the selected request."
                icon={Activity}
              >
                <div className="space-y-4">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <p className="break-all font-mono text-xs text-indigo-300">
                      {selectedTrace.trace_id}
                    </p>

                    <StatusBadge status={selectedTrace.status} />

                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">

                    <div className="rounded-lg border border-slate-800 p-4">

                      <Clock className="mb-2 h-5 w-5 text-indigo-400" />

                      <p className="text-xs text-slate-400">
                        Duration
                      </p>

                      <p className="mt-1 text-lg font-bold">
                        {selectedTrace.duration_ms.toFixed(1)} ms
                      </p>

                    </div>

                    <div className="rounded-lg border border-slate-800 p-4">

                      <Network className="mb-2 h-5 w-5 text-indigo-400" />

                      <p className="text-xs text-slate-400">
                        Services
                      </p>

                      <p className="mt-1 text-lg font-bold">
                        {selectedTrace.service_count}
                      </p>

                    </div>

                    <div className="rounded-lg border border-slate-800 p-4">

                      <AlertTriangle className="mb-2 h-5 w-5 text-red-400" />

                      <p className="text-xs text-slate-400">
                        Error Events
                      </p>

                      <p className="mt-1 text-lg font-bold text-red-400">
                        {selectedTrace.error_count}
                      </p>

                    </div>

                  </div>

                </div>
              </SectionCard>

              {/* Observed Services */}

              <SectionCard
                title="Observed Services"
                description="Services participating in the selected request."
                icon={Network}
              >
                <div className="flex flex-wrap gap-3">

                  {selectedTrace.services.map(
                    (service, index) => (
                      <div
                        key={`${service}-${index}`}
                        className="flex items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/5 px-4 py-3 text-xs text-indigo-300"
                      >
                        <Network className="h-4 w-4" />

                        {service}
                      </div>
                    ),
                  )}

                </div>
              </SectionCard>

              {/* First Observed Error */}

              {firstError && (
                <SectionCard
                  title="First Observed Error"
                  icon={AlertTriangle}
                >
                  <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">

                    <p className="text-sm font-semibold text-red-400">
                      {firstError.service}
                    </p>

                    <p className="mt-2 text-sm text-slate-300">
                      {firstError.message}
                    </p>

                    <p className="mt-3 font-mono text-xs text-slate-500">
                      {firstError.timestamp}
                    </p>

                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-amber-400">
                    The earliest recorded error is an investigation clue,
                    not proof of the underlying root cause.
                  </p>
                </SectionCard>
              )}

              {/* Execution Timeline */}

              <SectionCard
                title="Request Execution Timeline"
                description="Chronological application events correlated by trace ID."
                icon={Clock}
              >
                {traceLogs.length === 0 ? (
                  <EmptyState
                    title="Timeline Unavailable"
                    description="Individual log events are not available for this trace."
                    icon={Clock}
                  />
                ) : (
                  <div className="space-y-2">

                    {traceLogs.map((log, index) => {
                      const elapsed =
                        Date.parse(log.timestamp) -
                        firstTimestamp

                      const isError =
                        log.level.toUpperCase() === "ERROR"

                      const isWarning =
                        log.level.toUpperCase() === "WARNING"

                      return (
                        <div
                          key={`${log.timestamp}-${index}`}
                        >

                          <div
                            className={`rounded-xl border p-4 ${
                              isError
                                ? "border-red-500/25 bg-red-500/5"
                                : isWarning
                                  ? "border-amber-500/25 bg-amber-500/5"
                                  : "border-slate-800 bg-slate-950/40"
                            }`}
                          >

                            <div className="flex flex-wrap items-center justify-between gap-3">

                              <div className="flex items-center gap-3">

                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-xs font-bold text-indigo-400">
                                  {index + 1}
                                </span>

                                <p className="text-sm font-semibold text-slate-200">
                                  {log.service}
                                </p>

                              </div>

                              <StatusBadge status={log.level} />

                            </div>

                            <p className="mt-3 break-words text-sm leading-relaxed text-slate-300">
                              {log.message}
                            </p>

                            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">

                              <span className="font-mono">
                                {log.timestamp}
                              </span>

                              <span className="text-indigo-400">
                                +{elapsed.toFixed(1)} ms
                              </span>

                            </div>

                          </div>

                          {index < traceLogs.length - 1 && (
                            <div className="flex justify-center py-2">

                              <ArrowDown className="h-5 w-5 text-slate-600" />

                            </div>
                          )}

                        </div>
                      )
                    })}

                  </div>
                )}

                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  Timeline order represents recorded event timestamps,
                  not independently verified causal relationships.
                </p>

              </SectionCard>

            </>
          ) : (
            <SectionCard title="Trace Details">

              <EmptyState
                title="No Trace Selected"
                description="Select an available trace to inspect its execution."
                icon={Route}
              />

            </SectionCard>
          )}

        </div>

      </div>

    </div>
  )
}