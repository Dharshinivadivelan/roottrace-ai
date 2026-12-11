import { useCallback } from "react"

import {
  investigateScenario,
  investigateLogs,
  investigateFile,
  DEFAULT_MAX_ITERATIONS,
  DEFAULT_NOISE_COUNT,
} from "@/api/investigation.service"

import {
  ApiError,
  getApiErrorMessage,
} from "@/api/errors"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import type {
  InvestigationSource,
} from "@/stores/investigation.store"

import type {
  InvestigationApiResponse,
  ScenarioInvestigationOptions,
} from "@/types"

let activeRequest: {
  runId: string
  controller: AbortController
} | null = null

type InvestigationOperation = (
  signal: AbortSignal,
) => Promise<InvestigationApiResponse>

async function executeInvestigation(
  source: InvestigationSource,
  operation: InvestigationOperation,
): Promise<InvestigationApiResponse | null> {
  activeRequest?.controller.abort()

  const controller = new AbortController()

  const runId = useInvestigationStore
    .getState()
    .startInvestigation(source)

  activeRequest = {
    runId,
    controller,
  }

  try {
    const response = await operation(
      controller.signal,
    )

    if (
      controller.signal.aborted ||
      useInvestigationStore.getState().activeRunId !== runId
    ) {
      return null
    }

    useInvestigationStore
      .getState()
      .completeInvestigation(runId, response)

    return response
  } catch (error) {
    if (
      controller.signal.aborted ||
      (
        error instanceof ApiError &&
        error.code === "REQUEST_CANCELLED"
      )
    ) {
      useInvestigationStore
        .getState()
        .cancelInvestigation(runId)

      return null
    }

    useInvestigationStore
      .getState()
      .failInvestigation(
        runId,
        getApiErrorMessage(error),
      )

    return null
  } finally {
    if (activeRequest?.runId === runId) {
      activeRequest = null
    }
  }
}

export function useInvestigation() {
  const runStatus = useInvestigationStore(
    (state) => state.runStatus,
  )

  const result = useInvestigationStore(
    (state) => state.result,
  )

  const response = useInvestigationStore(
    (state) => state.response,
  )

  const error = useInvestigationStore(
    (state) => state.error,
  )

  const runScenario = useCallback(
    (
      scenario: string,
      options: ScenarioInvestigationOptions = {
        noise_count: DEFAULT_NOISE_COUNT,
        max_iterations: DEFAULT_MAX_ITERATIONS,
      },
    ) =>
      executeInvestigation(
        "scenario",
        (signal) =>
          investigateScenario(
            scenario,
            options,
            signal,
          ),
      ),
    [],
  )

  const runLogs = useCallback(
    (
      logs: unknown[],
      maxIterations = DEFAULT_MAX_ITERATIONS,
    ) =>
      executeInvestigation(
        "manual_logs",
        (signal) =>
          investigateLogs(
            logs,
            maxIterations,
            signal,
          ),
      ),
    [],
  )

  const runFile = useCallback(
    (
      file: File,
      maxIterations = DEFAULT_MAX_ITERATIONS,
    ) =>
      executeInvestigation(
        "file_upload",
        (signal) =>
          investigateFile(
            file,
            maxIterations,
            signal,
          ),
      ),
    [],
  )

  const cancel = useCallback(() => {
    if (!activeRequest) return

    const { runId, controller } = activeRequest

    controller.abort()

    useInvestigationStore
      .getState()
      .cancelInvestigation(runId)

    activeRequest = null
  }, [])

  const reset = useCallback(() => {
    activeRequest?.controller.abort()

    activeRequest = null

    useInvestigationStore
      .getState()
      .resetInvestigation()
  }, [])

  return {
    runStatus,
    result,
    response,
    error,

    isRunning: runStatus === "running",

    runScenario,
    runLogs,
    runFile,
    cancel,
    reset,
  }
}