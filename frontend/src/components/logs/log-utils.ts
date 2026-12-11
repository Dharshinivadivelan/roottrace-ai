export interface ExplorerLog {
  timestamp: string
  service: string
  level: string
  message: string
  trace_id?: string | null
}

export interface LogFilters {
  search: string
  level: string
  service: string
  traceId: string
  sortOrder: "asc" | "desc"
}

export const DEFAULT_LOG_FILTERS: LogFilters = {
  search: "",
  level: "ALL",
  service: "ALL",
  traceId: "",
  sortOrder: "asc",
}

export function isExplorerLog(
  value: unknown,
): value is ExplorerLog {
  if (typeof value !== "object" || value === null) {
    return false
  }

  const log = value as Record<string, unknown>

  return (
    typeof log.timestamp === "string" &&
    Number.isFinite(Date.parse(log.timestamp)) &&
    typeof log.service === "string" &&
    typeof log.level === "string" &&
    typeof log.message === "string" &&
    (
      log.trace_id === undefined ||
      log.trace_id === null ||
      typeof log.trace_id === "string"
    )
  )
}

export function extractLogs(
  investigation: unknown,
): ExplorerLog[] | null {
  if (
    typeof investigation !== "object" ||
    investigation === null ||
    !("logs" in investigation) ||
    !Array.isArray(investigation.logs)
  ) {
    return null
  }

  if (!investigation.logs.every(isExplorerLog)) {
    return null
  }

  return investigation.logs
}

export function filterLogs(
  logs: ExplorerLog[],
  filters: LogFilters,
): ExplorerLog[] {
  const search = filters.search.trim().toLowerCase()
  const traceId = filters.traceId.trim().toLowerCase()

  return logs
    .filter((log) => {
      const matchesSearch =
        !search ||
        [
          log.message,
          log.service,
          log.level,
          log.trace_id ?? "",
        ].some((value) =>
          value.toLowerCase().includes(search),
        )

      const matchesLevel =
        filters.level === "ALL" ||
        log.level.toUpperCase() === filters.level

      const matchesService =
        filters.service === "ALL" ||
        log.service === filters.service

      const matchesTrace =
        !traceId ||
        (log.trace_id ?? "")
          .toLowerCase()
          .includes(traceId)

      return (
        matchesSearch &&
        matchesLevel &&
        matchesService &&
        matchesTrace
      )
    })
    .sort((first, second) => {
      const difference =
        Date.parse(first.timestamp) -
        Date.parse(second.timestamp)

      return filters.sortOrder === "asc"
        ? difference
        : -difference
    })
}

export function getLogStatistics(
  logs: ExplorerLog[],
) {
  return {
    total: logs.length,

    info: logs.filter(
      (log) => log.level.toUpperCase() === "INFO",
    ).length,

    warning: logs.filter(
      (log) => log.level.toUpperCase() === "WARNING",
    ).length,

    error: logs.filter(
      (log) => log.level.toUpperCase() === "ERROR",
    ).length,
  }
}

export function getLogServices(
  logs: ExplorerLog[],
): string[] {
  return [...new Set(logs.map((log) => log.service))]
    .sort()
}

export function paginateLogs(
  logs: ExplorerLog[],
  page: number,
  pageSize = 20,
) {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new Error("Invalid page size")
  }

  const totalPages = Math.max(
    1,
    Math.ceil(logs.length / pageSize),
  )

  const requestedPage = Number.isFinite(page)
    ? Math.trunc(page)
    : 1

  const currentPage = Math.min(
    Math.max(1, requestedPage),
    totalPages,
  )

  const start = (currentPage - 1) * pageSize

  return {
    logs: logs.slice(start, start + pageSize),
    currentPage,
    totalPages,
    totalResults: logs.length,
  }
}

export function exportLogs(
  logs: ExplorerLog[],
): void {
  const blob = new Blob(
    [JSON.stringify(logs, null, 2)],
    { type: "application/json" },
  )

  const url = URL.createObjectURL(blob)

  const anchor = document.createElement("a")

  anchor.href = url
  anchor.download = `roottrace-logs-${Date.now()}.json`

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}