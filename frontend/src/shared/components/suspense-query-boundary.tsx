import { QueryErrorResetBoundary } from '@tanstack/react-query'
import { type ComponentType, type ReactNode, Suspense } from 'react'
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary'

type FallbackOption =
  | {
      /** Must be a stable (module-level) component: a new one each render remounts the fallback. */
      FallbackComponent: ComponentType<FallbackProps>
      fallbackRender?: never
    }
  | {
      /** Called as a function, so inline arrows are safe; it must not call hooks itself. */
      fallbackRender: (props: FallbackProps) => ReactNode
      FallbackComponent?: never
    }

type SuspenseQueryBoundaryProps = React.PropsWithChildren<
  FallbackOption & {
    loadingFallback: ReactNode
    /** Resets the error state (and retries the queries) when any key changes. */
    resetKeys?: unknown[]
  }
>

export function SuspenseQueryBoundary({
  loadingFallback,
  resetKeys,
  children,
  // A rest keeps the FallbackComponent | fallbackRender union intact for ErrorBoundary
  ...fallback
}: SuspenseQueryBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary {...fallback} onReset={reset} resetKeys={resetKeys}>
          <Suspense fallback={loadingFallback}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
