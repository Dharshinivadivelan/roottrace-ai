import { create } from "zustand"

import type {
  InvestigationApiResponse,
  IntegratedInvestigationResult,
} from "@/types"

export type InvestigationSource =
  | "scenario"
  | "manual_logs"
  | "file_upload"

export type InvestigationRunStatus =
  | "idle"
  | "running"
  | "success"
  | "error"
  | "cancelled"

interface InvestigationStore {
  source: InvestigationSource | null

  runStatus: InvestigationRunStatus

  response: InvestigationApiResponse | null

  result: IntegratedInvestigationResult | null

  error: string | null

  startedAt: string | null
  completedAt: string | null

  activeRunId: string | null

  startInvestigation: (
    source: InvestigationSource,
  ) => string

  completeInvestigation: (
    runId: string,
    response: InvestigationApiResponse,
  ) => void

  failInvestigation: (
    runId: string,
    error: string,
  ) => void

  cancelInvestigation: (
    runId: string,
  ) => void

  resetInvestigation: () => void
}

const initialState = {
  source: null,
  runStatus: "idle" as const,
  response: null,
  result: null,
  error: null,
  startedAt: null,
  completedAt: null,
  activeRunId: null,
}

export const useInvestigationStore =
  create<InvestigationStore>((set) => ({
    ...initialState,

    startInvestigation: (source) => {
      const runId = crypto.randomUUID()

      set({
        ...initialState,
        source,
        runStatus: "running",
        startedAt: new Date().toISOString(),
        activeRunId: runId,
      })

      return runId
    },

    completeInvestigation: (runId, response) => {
      set((state) => {
        if (
          state.activeRunId !== runId ||
          state.runStatus !== "running"
        ) {
          return state
        }

        return {
          response,
          result: response.investigation,
          runStatus: "success",
          error: null,
          completedAt: new Date().toISOString(),
          activeRunId: null,
        }
      })
    },

    failInvestigation: (runId, error) => {
      set((state) => {
        if (
          state.activeRunId !== runId ||
          state.runStatus !== "running"
        ) {
          return state
        }

        return {
          runStatus: "error",
          error,
          completedAt: new Date().toISOString(),
          activeRunId: null,
        }
      })
    },

    cancelInvestigation: (runId) => {
      set((state) => {
        if (
          state.activeRunId !== runId ||
          state.runStatus !== "running"
        ) {
          return state
        }

        return {
          runStatus: "cancelled",
          error: null,
          completedAt: new Date().toISOString(),
          activeRunId: null,
        }
      })
    },

    resetInvestigation: () => {
      set(initialState)
    },
  }))
  