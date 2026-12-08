import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from 'react-error-boundary'

import { createQueryClient } from '@/query-client'
import { createAppRouter } from '@/router'
import { RootErrorFallback } from '@/routes/-components'
import { AppProviders } from '@/shared'

import './index.css'

const queryClient = createQueryClient()
const router = createAppRouter({ queryClient })

const rootElement = document.getElementById('root')

if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary FallbackComponent={RootErrorFallback}>
        <AppProviders queryClient={queryClient}>
          <RouterProvider router={router} />
          <ReactQueryDevtools buttonPosition="bottom-right" />
        </AppProviders>
      </ErrorBoundary>
    </StrictMode>,
  )
}
