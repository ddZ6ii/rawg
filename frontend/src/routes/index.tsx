import {
  createFileRoute,
  defaultStringifySearch,
  redirect,
} from '@tanstack/react-router'

import { GamesSearchSchema } from '@/features/games/schemas'
import { createGamesQueryOptions } from '@/features/games/services'
import {
  toGamesParams,
  toGameQuery,
  toGamesSearch,
} from '@/features/games/utilities'
import { GamesPage } from '@/routes/-pages/games-page'

export const Route = createFileRoute('/')({
  validateSearch: GamesSearchSchema,
  // Canonicalize the URL: an invalid or unknown value is dropped by the
  // round trip, and the redirect replaces the current history entry. A search
  // key must be mapped in both `toGameQuery` and `toGamesSearch`, or every
  // valid value of it is dropped too
  beforeLoad: ({ search, location }) => {
    const canonical = toGamesSearch(toGameQuery(search))
    if (defaultStringifySearch(canonical) !== location.searchStr) {
      throw redirect({ to: '/', search: canonical })
    }
  },
  loaderDeps: ({ search }) => toGameQuery(search),
  loader: ({ context, deps: gameQuery }) => {
    // Intentionally not awaited: start the fetch early (no waterfall) but let the
    // route render immediately. `useSuspenseQuery` in the page then suspends on the
    // in-flight query and the Suspense fallback (`GameGridSkeleton`) shows, instead
    // of the router holding the previous page until the data arrives.
    context.queryClient
      .query(
        createGamesQueryOptions({
          options: toGamesParams(gameQuery),
          select: (response) => response.results,
        }),
      )
      .catch(() => {
        // Avoid an unhandled rejection. The router never sees this error: it is
        // handled at render time, where the page's `useSuspenseQuery` throws it to
        // the nearest React error boundary.
      })
  },
  component: GamesPage,
})
