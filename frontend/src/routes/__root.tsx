import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'

import { AppHeader, AppLayout, NavBar } from '@/routes/-components'
import { ThemeToggle } from '@/shared'

function RootLayout() {
  return (
    <>
      <AppLayout>
        <AppHeader>
          <NavBar />
          <ThemeToggle />
        </AppHeader>

        <Outlet />
      </AppLayout>

      <TanStackRouterDevtools position="bottom-left" />
    </>
  )
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    component: RootLayout,
  },
)
