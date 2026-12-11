import { API_ENDPOINTS } from "./config"

import {
  apiGet,
  apiPost,
  apiUpload,
} from "./client"

import { ApiError } from "./errors"

import {
  validateScenarioResponse,
  validateExternalResponse,
} from "./validators"

import type {
  ScenarioInvestigationOptions,
  ScenarioInvestigationResponse,
  ExternalInvestigationResponse,
} from "@/types"

export const MAX_LOG_BATCH_SIZE = 10_000

export const MAX_UPLOAD_SIZE =
  5 * 1024 * 1024

export const DEFAULT_MAX_ITERATIONS = 3

export const DEFAULT_NOISE_COUNT = 20

export function validateMaxIterations(
  value: number,
): void {
  if (
    !Number.isInteger(value) ||
    value < 1 ||
    value > 10
  ) {
    throw new ApiError(
      "Maximum iterations must be an integer between 1 and 10.",
      "VALIDATION_ERROR",
    )
  }
}

export function validateNoiseCount(
  value: number,
): void {
  if (
    !Number.isInteger(value) ||
    value < 0 ||
    value > 1000
  ) {
    throw new ApiError(
      "Noise count must be an integer between 0 and 1000.",
      "VALIDATION_ERROR",
    )
  }
}

export function validateUploadFile(
  file: File,
): void {
  if (!file.name.toLowerCase().endsWith(".json")) {
    throw new ApiError(
      "Only JSON files are supported.",
      "VALIDATION_ERROR",
    )
  }

  if (file.size === 0) {
    throw new ApiError(
      "The selected file is empty.",
      "VALIDATION_ERROR",
    )
  }

  if (file.size > MAX_UPLOAD_SIZE) {
    throw new ApiError(
      "The maximum allowed file size is 5 MB.",
      "VALIDATION_ERROR",
    )
  }
}

export async function getScenarios(
  signal?: AbortSignal,
): Promise<unknown> {
  return apiGet(
    API_ENDPOINTS.scenarios,
    { signal },
  )
}

export async function investigateScenario(
  scenario: string,
  options: ScenarioInvestigationOptions = {
    noise_count: DEFAULT_NOISE_COUNT,
    max_iterations: DEFAULT_MAX_ITERATIONS,
  },
  signal?: AbortSignal,
): Promise<ScenarioInvestigationResponse> {
  const scenarioName = scenario.trim()

  if (!scenarioName) {
    throw new ApiError(
      "Please select an incident scenario.",
      "VALIDATION_ERROR",
    )
  }

  validateNoiseCount(options.noise_count)

  validateMaxIterations(
    options.max_iterations,
  )

  const params = new URLSearchParams({
    noise_count: String(options.noise_count),
    max_iterations: String(options.max_iterations),
  })

  const endpoint =
    `${API_ENDPOINTS.investigateScenario(scenarioName)}?${params}`

  const response = await apiGet<unknown>(
    endpoint,
    { signal },
  )

  return validateScenarioResponse(response)
}

export async function investigateLogs(
  logs: unknown[],
  maxIterations = DEFAULT_MAX_ITERATIONS,
  signal?: AbortSignal,
): Promise<ExternalInvestigationResponse> {
  validateMaxIterations(maxIterations)

  if (!Array.isArray(logs)) {
    throw new ApiError(
      "Logs must be provided as an array.",
      "VALIDATION_ERROR",
    )
  }

  if (logs.length > MAX_LOG_BATCH_SIZE) {
    throw new ApiError(
      "A maximum of 10,000 logs is allowed per investigation.",
      "VALIDATION_ERROR",
    )
  }

  const response = await apiPost<unknown>(
    API_ENDPOINTS.investigateLogs,
    {
      logs,
      max_iterations: maxIterations,
    },
    { signal },
  )

  return validateExternalResponse(response)
}

export async function investigateFile(
  file: File,
  maxIterations = DEFAULT_MAX_ITERATIONS,
  signal?: AbortSignal,
): Promise<ExternalInvestigationResponse> {
  validateUploadFile(file)

  validateMaxIterations(maxIterations)

  const formData = new FormData()

  formData.append("file", file)

  const params = new URLSearchParams({
    max_iterations: String(maxIterations),
  })

  const endpoint =
    `${API_ENDPOINTS.investigateFile}?${params}`

  const response = await apiUpload<unknown>(
    endpoint,
    formData,
    { signal },
  )

  return validateExternalResponse(response)
}