import { useMemo, useState } from "react"

import {
  ScrollText,
  Info,
  AlertTriangle,
  AlertCircle,
  Search,
  Download,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Filter,
} from "lucide-react"

import {
  PageHeader,
  MetricCard,
  SectionCard,
  StatusBadge,
  EmptyState,
  ErrorState,
  LoadingState,
  InvestigationRequired,
  KeyValueList,
} from "@/components/shared"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import {
  DEFAULT_LOG_FILTERS,
  extractLogs,
  filterLogs,
  getLogStatistics,
  getLogServices,
  paginateLogs,
  exportLogs,
} from "@/components/logs/log-utils"

import type {
  ExplorerLog,
  LogFilters,
} from "@/components/logs/log-utils"

const PAGE_SIZE = 20

const EMPTY_LOGS: ExplorerLog[] = []

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-indigo-500"

export default function LogExplorerPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  const runStatus = useInvestigationStore(
    (state) => state.runStatus,
  )

  const [filters, setFilters] =
    useState<LogFilters>(DEFAULT_LOG_FILTERS)

  const [page, setPage] = useState(1)

  const [selectedLog, setSelectedLog] =
    useState<{
      investigationId: string
      log: ExplorerLog
    } | null>(null)

  const extractedLogs = useMemo(
    () => extractLogs(result?.investigation),
    [result],
  )

  const logs = extractedLogs ?? EMPTY_LOGS

  const statistics = useMemo(
    () => getLogStatistics(logs),
    [logs],
  )

  const services = useMemo(
    () => getLogServices(logs),
    [logs],
  )

  const filteredLogs = useMemo(
    () => filterLogs(logs, filters),
    [logs, filters],
  )

  const pagination = useMemo(
    () => paginateLogs(filteredLogs, page, PAGE_SIZE),
    [filteredLogs, page],
  )

  const activeLog =
    selectedLog?.investigationId ===
    result?.investigation_id
      ? selectedLog?.log
      : null

  function updateFilter<K extends keyof LogFilters>(
    key: K,
    value: LogFilters[K],
  ) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }))

    setPage(1)
    setSelectedLog(null)
  }

  function resetFilters() {
    setFilters(DEFAULT_LOG_FILTERS)
    setPage(1)
    setSelectedLog(null)
  }

  const header = (
    <PageHeader
      title="Log Explorer"
      description="Search and inspect application logs associated with the current investigation."
      icon={ScrollText}
      actions={
        <button
          type="button"
          disabled={
            filteredLogs.length === 0 ||
            runStatus === "running"
          }
          onClick={() => exportLogs(filteredLogs)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Export JSON
        </button>
      }
    />
  )

  if (runStatus === "running") {
    return (
      <div className="space-y-6">
        {header}

        <LoadingState
          title="Investigation in Progress"
          description="Application logs will be available after the investigation completes."
        />
      </div>
    )
  }

  if (!result) {
    return (
      <div className="space-y-6">
        {header}

        <InvestigationRequired
          description="Run an investigation to search and inspect its application logs."
        />
      </div>
    )
  }

  if (extractedLogs === null) {
    return (
      <div className="space-y-6">
        {header}

        <ErrorState
          title="Application Logs Unavailable"
          message="The investigation response does not contain a valid raw log collection. Check the backend log integration and run a new investigation."
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {header}

      {runStatus !== "success" && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">
          Displaying logs from the retained investigation.
        </div>
      )}

      {/* Log Statistics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          title="Total Logs"
          value={statistics.total}
          icon={ScrollText}
          tone="default"
        />

        <MetricCard
          title="Information Logs"
          value={statistics.info}
          icon={Info}
          tone="info"
        />

        <MetricCard
          title="Warning Logs"
          value={statistics.warning}
          icon={AlertTriangle}
          tone="warning"
        />

        <MetricCard
          title="Error Logs"
          value={statistics.error}
          icon={AlertCircle}
          tone="danger"
        />

      </div>

      {/* Filters */}

      <SectionCard
        title="Log Filters"
        description="Narrow down application events using multiple filters."
        icon={Filter}
        actions={
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </button>
        }
      >
        <div className="space-y-4">

          <div className="relative">

            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

            <input
              type="search"
              aria-label="Search application logs"
              placeholder="Search messages, services or trace IDs..."
              value={filters.search}
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
              className={`${inputClass} pl-10`}
            />

          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div className="space-y-2">

              <label
                htmlFor="log-level"
                className="text-xs font-medium text-slate-400"
              >
                Severity Level
              </label>

              <select
                id="log-level"
                value={filters.level}
                onChange={(event) =>
                  updateFilter("level", event.target.value)
                }
                className={inputClass}
              >
                <option value="ALL">All Levels</option>
                <option value="INFO">INFO</option>
                <option value="WARNING">WARNING</option>
                <option value="ERROR">ERROR</option>
              </select>

            </div>

            <div className="space-y-2">

              <label
                htmlFor="log-service"
                className="text-xs font-medium text-slate-400"
              >
                Application Service
              </label>

              <select
                id="log-service"
                value={filters.service}
                onChange={(event) =>
                  updateFilter("service", event.target.value)
                }
                className={inputClass}
              >
                <option value="ALL">All Services</option>

                {services.map((service) => (
                  <option key={service} value={service}>
                    {service}
                  </option>
                ))}
              </select>

            </div>

            <div className="space-y-2">

              <label
                htmlFor="log-trace"
                className="text-xs font-medium text-slate-400"
              >
                Trace ID
              </label>

              <input
                id="log-trace"
                type="text"
                placeholder="Enter trace ID"
                value={filters.traceId}
                onChange={(event) =>
                  updateFilter("traceId", event.target.value)
                }
                className={inputClass}
              />

            </div>

            <div className="space-y-2">

              <label
                htmlFor="log-sort"
                className="text-xs font-medium text-slate-400"
              >
                Timestamp Order
              </label>

              <select
                id="log-sort"
                value={filters.sortOrder}
                onChange={(event) =>
                  updateFilter(
                    "sortOrder",
                    event.target.value === "desc"
                      ? "desc"
                      : "asc",
                  )
                }
                className={inputClass}
              >
                <option value="asc">Oldest First</option>
                <option value="desc">Newest First</option>
              </select>

            </div>

          </div>

        </div>
      </SectionCard>

      {/* Log Table */}

      <SectionCard
        title="Application Logs"
        description={`${filteredLogs.length} matching logs out of ${logs.length} total logs`}
        icon={ScrollText}
      >
        {filteredLogs.length === 0 ? (
          <EmptyState
            title="No Matching Logs"
            description="No application logs match the current filters."
            icon={Search}
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="space-y-4">

            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px] text-left text-sm">

                <thead className="border-b border-slate-800 bg-slate-950/50 text-xs text-slate-400">

                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Timestamp
                    </th>

                    <th scope="col" className="px-4 py-3">
                      Level
                    </th>

                    <th scope="col" className="px-4 py-3">
                      Service
                    </th>

                    <th scope="col" className="px-4 py-3">
                      Message
                    </th>

                    <th scope="col" className="px-4 py-3">
                      Trace ID
                    </th>

                    <th scope="col" className="px-4 py-3">
                      Details
                    </th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-800">

                  {pagination.logs.map((log, index) => (
                    <tr
                      key={`${log.timestamp}-${log.trace_id}-${index}`}
                      className="transition-colors hover:bg-slate-800/30"
                    >

                      <td className="whitespace-nowrap px-4 py-4 font-mono text-xs text-slate-400">
                        {new Date(log.timestamp).toISOString()}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={log.level} />
                      </td>

                      <td className="px-4 py-4 font-medium text-indigo-300">
                        {log.service}
                      </td>

                      <td className="max-w-sm break-words px-4 py-4 text-xs leading-relaxed text-slate-300">
                        {log.message}
                      </td>

                      <td
                        title={log.trace_id ?? "Uncorrelated"}
                        className="max-w-40 truncate px-4 py-4 font-mono text-xs text-slate-500"
                      >
                        {log.trace_id ?? "Uncorrelated"}
                      </td>

                      <td className="px-4 py-4">

                        <button
                          type="button"
                          aria-label={`Inspect log ${index + 1}`}
                          onClick={() =>
                            setSelectedLog({
                              investigationId:
                                result.investigation_id,
                              log,
                            })
                          }
                          className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800 hover:text-indigo-400"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div>

            {/* Pagination */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4">

              <p className="text-xs text-slate-400">
                Showing{" "}
                {(pagination.currentPage - 1) * PAGE_SIZE + 1}
                {" – "}
                {Math.min(
                  pagination.currentPage * PAGE_SIZE,
                  pagination.totalResults,
                )}
                {" of "}
                {pagination.totalResults} logs
              </p>

              <div className="flex items-center gap-3">

                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={pagination.currentPage === 1}
                  onClick={() =>
                    setPage(pagination.currentPage - 1)
                  }
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <span className="text-xs text-slate-400">
                  Page {pagination.currentPage} of{" "}
                  {pagination.totalPages}
                </span>

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={
                    pagination.currentPage ===
                    pagination.totalPages
                  }
                  onClick={() =>
                    setPage(pagination.currentPage + 1)
                  }
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

              </div>

            </div>

          </div>
        )}
      </SectionCard>

      {/* Individual Log Inspection */}

      {activeLog && (
        <SectionCard
          title="Log Inspection"
          description="Complete details of the selected application event."
          icon={Eye}
          actions={
            <button
              type="button"
              aria-label="Close log inspection"
              onClick={() => setSelectedLog(null)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          }
        >
          <KeyValueList
            items={[
              {
                label: "Timestamp",
                value: activeLog.timestamp,
              },
              {
                label: "Service",
                value: activeLog.service,
              },
              {
                label: "Severity",
                value: <StatusBadge status={activeLog.level} />,
              },
              {
                label: "Trace ID",
                value: activeLog.trace_id ?? "Uncorrelated",
              },
              {
                label: "Message",
                value: activeLog.message,
              },
            ]}
          />

          <div className="mt-5">

            <h3 className="mb-3 text-sm font-semibold text-slate-300">
              Raw JSON
            </h3>

            <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-6 text-emerald-400">
              {JSON.stringify(activeLog, null, 2)}
            </pre>

          </div>

        </SectionCard>
      )}

    </div>
  )
}