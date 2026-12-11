import { QueryClient } from "@tanstack/react-query"

import { ApiError } from "@/api/errors"

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,

      gcTime: 5 * 60_000,

      refetchOnWindowFocus: false,

      retry: (failureCount, error) => {
        if (failureCount >= 1) {
          return false
        }

        if (error instanceof ApiError) {
          return (
            error.code === "NETWORK_ERROR" ||
            error.code === "TIMEOUT" ||
            error.status === 503
          )
        }

        return false
      },
    },

    mutations: {
      retry: false,
    },
  },
})