import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'

import { createAppRouter } from '@/router'
import { AppProviders } from '@/shared'

import { createTestQueryClient } from './create-test-query-client'

export function renderWithRouter(url = '/') {
  const queryClient = createTestQueryClient()

  const router = createAppRouter({
    queryClient,
    history: createMemoryHistory({ initialEntries: [url] }),
  })

  return {
    router,
    ...render(
      <AppProviders queryClient={queryClient}>
        <RouterProvider router={router} />
      </AppProviders>,
    ),
  }
}
