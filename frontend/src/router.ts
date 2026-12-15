import type { QueryClient } from '@tanstack/react-query'
import { createRouter, type RouterHistory } from '@tanstack/react-router'

import {
  DefaultErrorComponent,
  DefaultNotFoundComponent,
} from '@/routes/-components'
import { routeTree } from '@/routeTree.gen'
import { searchParamsOptions } from '@/shared/utilities'

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
  interface HistoryState {
    /** The entry was created by typing: the next typed commit replaces it instead of pushing. */
    typingSession?: true
  }
}

export function createAppRouter({
  history,
  queryClient,
}: {
  queryClient: QueryClient
  history?: RouterHistory
}) {
  return createRouter({
    routeTree,
    context: { queryClient },
    history,
    // No JSON layer: every search param is a flat string
    ...searchParamsOptions,
    defaultErrorComponent: DefaultErrorComponent,
    defaultNotFoundComponent: DefaultNotFoundComponent,
    defaultPreload: false,
    // TanStack Query owns the cache: with 0, every preload runs the loader
    // and Query decides whether the data is fresh enough to skip a fetch
    defaultPreloadStaleTime: 0,
    // No restoring of saved positions on Back/Forward. The router still resets
    // the scroll to the top on every navigation (`resetScroll`, on by
    // default), and the app relies on it: a new Game query starts at the top
    scrollRestoration: false,
  })
}
