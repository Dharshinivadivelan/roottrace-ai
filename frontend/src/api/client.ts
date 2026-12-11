import { API_CONFIG } from "./config"

import {
  ApiError,
  getHttpErrorMessage,
} from "./errors"

export interface ApiRequestOptions {
  method?: "GET" | "POST"
  body?: unknown
  formData?: FormData
  timeout?: number
  signal?: AbortSignal
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    formData,
    timeout = API_CONFIG.timeout,
    signal,
  } = options

  if (body !== undefined && formData !== undefined) {
    throw new ApiError(
      "A request cannot contain both JSON and form data.",
      "VALIDATION_ERROR",
    )
  }

  const timeoutSignal = AbortSignal.timeout(timeout)

  const requestSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal

  const headers = new Headers({
    Accept: "application/json",
  })

  let requestBody: BodyInit | undefined

  if (formData !== undefined) {
    requestBody = formData
  } else if (body !== undefined) {
    headers.set(
      "Content-Type",
      "application/json",
    )

    requestBody = JSON.stringify(body)
  }

  try {
    const response = await fetch(
      `${API_CONFIG.baseUrl}${endpoint}`,
      {
        method,
        headers,
        body: requestBody,
        signal: requestSignal,
        cache: "no-store",
      },
    )

    if (!response.ok) {
      let details: unknown = null

      try {
        details = await response.json()
      } catch {
        details = null
      }

      throw new ApiError(
        getHttpErrorMessage(response.status),
        "HTTP_ERROR",
        response.status,
        details,
      )
    }

    let data: unknown

    try {
      data = await response.json()
    } catch (error) {
      if (requestSignal.aborted) {
        throw error
      }

      throw new ApiError(
        "The backend returned an invalid JSON response.",
        "INVALID_RESPONSE",
        response.status,
      )
    }

    return data as T
  } catch (error) {
    if (signal?.aborted) {
      throw new ApiError(
        "The request was cancelled.",
        "REQUEST_CANCELLED",
      )
    }

    if (timeoutSignal.aborted) {
      throw new ApiError(
        "The request timed out. Please try again.",
        "TIMEOUT",
      )
    }

    if (error instanceof ApiError) {
      throw error
    }

    throw new ApiError(
      "Unable to connect to the backend. Check whether the server is running.",
      "NETWORK_ERROR",
    )
  }
}

export function apiGet<T>(
  endpoint: string,
  options: Omit<ApiRequestOptions, "method"> = {},
): Promise<T> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: "GET",
  })
}

export function apiPost<T>(
  endpoint: string,
  body: unknown,
  options: Omit<
    ApiRequestOptions,
    "method" | "body" | "formData"
  > = {},
): Promise<T> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: "POST",
    body,
  })
}

export function apiUpload<T>(
  endpoint: string,
  formData: FormData,
  options: Omit<
    ApiRequestOptions,
    "method" | "body" | "formData"
  > = {},
): Promise<T> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: "POST",
    formData,
  })
}