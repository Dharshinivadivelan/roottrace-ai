import {
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  useInvestigationStore,
} from "../src/stores/investigation.store"

import type {
  ExternalInvestigationResponse,
} from "../src/types"

function getStore() {
  return useInvestigationStore.getState()
}

const emptyResponse: ExternalInvestigationResponse = {
  source: "external_logs",
  status: "NO_DATA",

  ingestion: {
    ingestion_id: "test-ingestion",

    summary: {
      status: "EMPTY_BATCH",
      total_received: 0,
      accepted_logs: 0,
      rejected_logs: 0,
      correlated_logs: 0,
      uncorrelated_logs: 0,
      acceptance_rate: 0,
    },

    rejected_logs: [],
  },

  investigation: null,
}

beforeEach(() => {
  getStore().resetInvestigation()
})

describe("Investigation store", () => {
  it("starts with idle status", () => {
    expect(getStore().runStatus).toBe("idle")
  })

  it("starts without investigation results", () => {
    expect(getStore().result).toBeNull()
  })

  it("starts without errors", () => {
    expect(getStore().error).toBeNull()
  })

  it("starts a scenario investigation", () => {
    getStore().startInvestigation("scenario")

    expect(getStore().runStatus).toBe("running")

    expect(getStore().source).toBe("scenario")
  })

  it("supports manual logs", () => {
    getStore().startInvestigation("manual_logs")

    expect(getStore().source).toBe("manual_logs")
  })

  it("supports file uploads", () => {
    getStore().startInvestigation("file_upload")

    expect(getStore().source).toBe("file_upload")
  })

  it("generates a unique run ID", () => {
    const first = getStore()
      .startInvestigation("scenario")

    const second = getStore()
      .startInvestigation("scenario")

    expect(first).not.toBe(second)
  })

  it("records investigation start time", () => {
    getStore().startInvestigation("scenario")

    expect(getStore().startedAt).not.toBeNull()
  })

  it("stores completed API responses", () => {
    const runId = getStore()
      .startInvestigation("manual_logs")

    getStore().completeInvestigation(
      runId,
      emptyResponse,
    )

    expect(getStore().runStatus).toBe("success")

    expect(getStore().response).toEqual(
      emptyResponse,
    )
  })

  it("supports responses without investigation data", () => {
    const runId = getStore()
      .startInvestigation("manual_logs")

    getStore().completeInvestigation(
      runId,
      emptyResponse,
    )

    expect(getStore().result).toBeNull()
  })

  it("records completion time", () => {
    const runId = getStore()
      .startInvestigation("manual_logs")

    getStore().completeInvestigation(
      runId,
      emptyResponse,
    )

    expect(getStore().completedAt).not.toBeNull()
  })

  it("handles investigation errors", () => {
    const runId = getStore()
      .startInvestigation("scenario")

    getStore().failInvestigation(
      runId,
      "Backend unavailable",
    )

    expect(getStore().runStatus).toBe("error")

    expect(getStore().error).toBe(
      "Backend unavailable",
    )
  })

  it("clears previous errors on a new run", () => {
    const runId = getStore()
      .startInvestigation("scenario")

    getStore().failInvestigation(
      runId,
      "Previous error",
    )

    getStore().startInvestigation("scenario")

    expect(getStore().error).toBeNull()
  })

  it("supports investigation cancellation", () => {
    const runId = getStore()
      .startInvestigation("scenario")

    getStore().cancelInvestigation(runId)

    expect(getStore().runStatus).toBe("cancelled")
  })

  it("rejects stale successful responses", () => {
    const first = getStore()
      .startInvestigation("manual_logs")

    const second = getStore()
      .startInvestigation("scenario")

    getStore().completeInvestigation(
      first,
      emptyResponse,
    )

    expect(getStore().activeRunId).toBe(second)

    expect(getStore().runStatus).toBe("running")

    expect(getStore().response).toBeNull()
  })

  it("rejects stale error responses", () => {
    const first = getStore()
      .startInvestigation("scenario")

    getStore().startInvestigation("file_upload")

    getStore().failInvestigation(
      first,
      "Stale error",
    )

    expect(getStore().error).toBeNull()

    expect(getStore().runStatus).toBe("running")
  })

  it("rejects responses after cancellation", () => {
    const runId = getStore()
      .startInvestigation("manual_logs")

    getStore().cancelInvestigation(runId)

    getStore().completeInvestigation(
      runId,
      emptyResponse,
    )

    expect(getStore().runStatus).toBe("cancelled")

    expect(getStore().response).toBeNull()
  })

  it("rejects responses after reset", () => {
    const runId = getStore()
      .startInvestigation("manual_logs")

    getStore().resetInvestigation()

    getStore().completeInvestigation(
      runId,
      emptyResponse,
    )

    expect(getStore().runStatus).toBe("idle")

    expect(getStore().response).toBeNull()
  })

  it("clears active run ID after completion", () => {
    const runId = getStore()
      .startInvestigation("manual_logs")

    getStore().completeInvestigation(
      runId,
      emptyResponse,
    )

    expect(getStore().activeRunId).toBeNull()
  })

  it("resets investigation state", () => {
    getStore().startInvestigation("scenario")

    getStore().resetInvestigation()

    expect(getStore().runStatus).toBe("idle")

    expect(getStore().source).toBeNull()

    expect(getStore().startedAt).toBeNull()

    expect(getStore().completedAt).toBeNull()

    expect(getStore().activeRunId).toBeNull()
  })
})