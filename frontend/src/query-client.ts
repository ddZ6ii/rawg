import { type DefaultOptions, QueryClient } from '@tanstack/react-query'

import { isRetryableError } from '@/shared'

export function createQueryClient(overrides?: DefaultOptions['queries']) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Prevent staleness-based refetches since data is not expected to change (no mutations)
        staleTime: Infinity,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: (failureCount, error) =>
          isRetryableError(error) && failureCount < 3,
        throwOnError: false,
        ...overrides,
      },
    },
  })
}
