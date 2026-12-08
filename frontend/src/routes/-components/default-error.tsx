import type { ErrorComponentProps } from '@tanstack/react-router'

import { RootErrorFallback } from './root-error-fallback'

/** Router adapter: shows the root error fallback for errors thrown during routing. */
export function DefaultErrorComponent({ error, reset }: ErrorComponentProps) {
  return <RootErrorFallback error={error} resetErrorBoundary={reset} />
}
