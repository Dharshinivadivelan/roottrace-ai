import { useCallback, useEffect, useState } from "react"

import {
  API_CONFIG,
  API_ENDPOINTS,
} from "@/api/config"

export type BackendConnectionStatus =
  | "checking"
  | "connected"
  | "disconnected"

interface ConnectionState {
  status: BackendConnectionStatus
  latency: number | null
  lastChecked: string | null
  error: string | null
}

async function fetchBackendStatus(
  signal?: AbortSignal,
): Promise<ConnectionState> {
  const startedAt = performance.now()

  const timeoutSignal = AbortSignal.timeout(
    API_CONFIG.healthCheckTimeout,
  )

  const requestSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal

  try {
    const response = await fetch(
      `${API_CONFIG.baseUrl}${API_ENDPOINTS.agentStatus}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        signal: requestSignal,
        cache: "no-store",
      },
    )

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const data = await response.json()

    if (data.status !== "AVAILABLE") {
      throw new Error(
        "Unexpected agent status response",
      )
    }

    return {
      status: "connected",
      latency: Math.round(
        performance.now() - startedAt,
      ),
      lastChecked: new Date().toISOString(),
      error: null,
    }
  } catch (err) {
    return {
      status: "disconnected",
      latency: null,
      lastChecked: new Date().toISOString(),
      error: timeoutSignal.aborted
        ? "Backend connection timed out"
        : err instanceof Error
          ? err.message
          : "Backend connection failed",
    }
  }
}

export function useBackendConnection() {
  const [connection, setConnection] =
    useState<ConnectionState>({
      status: "checking",
      latency: null,
      lastChecked: null,
      error: null,
    })

  useEffect(() => {
    const controller = new AbortController()

    void fetchBackendStatus(
      controller.signal,
    ).then((result) => {
      if (!controller.signal.aborted) {
        setConnection(result)
      }
    })

    return () => controller.abort()
  }, [])

  const checkConnection = useCallback(async () => {
    setConnection((previous) => ({
      ...previous,
      status: "checking",
      latency: null,
      error: null,
    }))

    const result = await fetchBackendStatus()

    setConnection(result)
  }, [])

  return {
    ...connection,
    checkConnection,
  }
}