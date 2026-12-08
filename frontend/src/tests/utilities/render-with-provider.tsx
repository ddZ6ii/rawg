import { Suspense, useState } from 'react'

import { AppProviders } from '@/shared'

import { createTestQueryClient } from './create-test-query-client'

export function RenderWithProvider({ children }: React.PropsWithChildren) {
  // Create the client once and keep it (preserves the cache between re-renders)
  const [queryClient] = useState(createTestQueryClient)

  return (
    <AppProviders queryClient={queryClient}>
      <Suspense fallback={null}>{children}</Suspense>
    </AppProviders>
  )
}
