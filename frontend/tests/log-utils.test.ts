import { describe, expect, it } from "vitest"

import {
    DEFAULT_LOG_FILTERS,
    extractLogs,
    filterLogs,
    getLogStatistics,
    getLogServices,
    paginateLogs,
    isExplorerLog,
} from "../src/components/logs/log-utils"

import type {
    ExplorerLog,
} from "../src/components/logs/log-utils"

const logs: ExplorerLog[] = [
    {
        timestamp: "2026-01-01T10:00:00Z",
        service: "api-gateway",
        level: "INFO",
        message: "Request received",
        trace_id: "trace-001",
    },
    {
        timestamp: "2026-01-01T10:00:01Z",
        service: "database-service",
        level: "ERROR",
        message: "Database connection failed",
        trace_id: "trace-001",
    },
    {
        timestamp: "2026-01-01T10:00:02Z",
        service: "order-service",
        level: "WARNING",
        message: "Request retry",
        trace_id: "trace-002",
    },
]

describe("Log extraction", () => {
    it("extracts valid investigation logs", () => {
        expect(extractLogs({ logs })).toEqual(logs)
    })

    it("preserves empty log collections", () => {
        expect(extractLogs({ logs: [] })).toEqual([])
    })

    it("handles missing logs", () => {
        expect(extractLogs({})).toBeNull()
    })

    it("handles undefined investigations", () => {
        expect(extractLogs(undefined)).toBeNull()
    })

    it("rejects invalid collections", () => {
        expect(extractLogs({ logs: [null] })).toBeNull()
    })

    it("rejects invalid timestamps", () => {
        expect(
            isExplorerLog({
                ...logs[0],
                timestamp: "invalid",
            }),
        ).toBe(false)
    })

    it("accepts uncorrelated logs", () => {
        expect(
            isExplorerLog({
                ...logs[0],
                trace_id: null,
            }),
        ).toBe(true)
    })
})

describe("Log filtering", () => {
    it("returns all logs by default", () => {
        expect(
            filterLogs(logs, DEFAULT_LOG_FILTERS),
        ).toHaveLength(3)
    })

    it("searches messages case-insensitively", () => {
        expect(
            filterLogs(logs, {
                ...DEFAULT_LOG_FILTERS,
                search: "DATABASE CONNECTION",
            }),
        ).toHaveLength(1)
    })

    it("filters severity levels", () => {
        expect(
            filterLogs(logs, {
                ...DEFAULT_LOG_FILTERS,
                level: "ERROR",
            }),
        ).toEqual([logs[1]])
    })

    it("filters application services", () => {
        expect(
            filterLogs(logs, {
                ...DEFAULT_LOG_FILTERS,
                service: "order-service",
            }),
        ).toEqual([logs[2]])
    })

    it("filters trace IDs", () => {
        expect(
            filterLogs(logs, {
                ...DEFAULT_LOG_FILTERS,
                traceId: "trace-001",
            }),
        ).toHaveLength(2)
    })

    it("combines multiple filters", () => {
        expect(
            filterLogs(logs, {
                ...DEFAULT_LOG_FILTERS,
                traceId: "trace-001",
                level: "ERROR",
            }),
        ).toEqual([logs[1]])
    })

    it("returns no results for unmatched searches", () => {
        expect(
            filterLogs(logs, {
                ...DEFAULT_LOG_FILTERS,
                search: "not-found",
            }),
        ).toEqual([])
    })

    it("sorts newest logs first", () => {
        expect(
            filterLogs(logs, {
                ...DEFAULT_LOG_FILTERS,
                sortOrder: "desc",
            })[0],
        ).toEqual(logs[2])
    })

    it("does not mutate original logs", () => {
        filterLogs(logs, {
            ...DEFAULT_LOG_FILTERS,
            sortOrder: "desc",
        })

        expect(logs[0].service).toBe("api-gateway")
    })
})

describe("Log statistics", () => {
    it("calculates severity counts", () => {
        expect(getLogStatistics(logs)).toEqual({
            total: 3,
            info: 1,
            warning: 1,
            error: 1,
        })
    })

    it("handles empty log statistics", () => {
        expect(getLogStatistics([])).toEqual({
            total: 0,
            info: 0,
            warning: 0,
            error: 0,
        })
    })

    it("returns unique services", () => {
        expect(
            getLogServices([...logs, logs[0]]),
        ).toHaveLength(3)
    })
})

describe("Log pagination", () => {
    it("returns the requested page size", () => {
        expect(
            paginateLogs(logs, 1, 2).logs,
        ).toHaveLength(2)
    })

    it("returns remaining logs on the final page", () => {
        expect(
            paginateLogs(logs, 2, 2).logs,
        ).toEqual([logs[2]])
    })

    it("clamps invalid page numbers", () => {
        expect(
            paginateLogs(logs, 100, 2).currentPage,
        ).toBe(2)
    })

    it("handles empty results", () => {
        expect(
            paginateLogs([], 1).totalResults,
        ).toBe(0)
    })

    it("rejects invalid page sizes", () => {
        expect(() =>
            paginateLogs(logs, 1, 0),
        ).toThrow()
    })
})
