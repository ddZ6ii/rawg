import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'

import { TooltipProvider } from '@/shared/components/ui'

import { ThemeContextProvider } from './theme-context-provider'

export function AppProviders({
  children,
  queryClient,
}: React.PropsWithChildren<{ queryClient: QueryClient }>) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeContextProvider>{children}</ThemeContextProvider>
      </TooltipProvider>
    </QueryClientProvider>
  )
}
