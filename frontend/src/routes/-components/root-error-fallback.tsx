import type { FallbackProps } from 'react-error-boundary'

import { ErrorView, reloadPage } from '@/shared'

/**
 * `react-error-boundary` fallback for the app root (`main.tsx`). Renders
 * outside the router and providers, so its retry reloads the page: nothing
 * in memory can be trusted.
 */
export function RootErrorFallback({ error }: FallbackProps) {
  return (
    <ErrorView
      error={error}
      retryLabel="Reload page"
      className="min-h-dvh"
      onRetry={reloadPage}
    />
  )
}
