import { createFileRoute, redirect } from '@tanstack/react-router'

import { GamesSearchSchema } from '@/features/games/schemas'
import { createGamesInfiniteQueryOptions } from '@/features/games/services'
import {
  toGameQuery,
  toGamesParams,
  toGamesSearch,
} from '@/features/games/utilities'
import { GamesPage } from '@/routes/-pages/games-page'
import { isCurrentSearchParams } from '@/shared/utilities'

export const Route = createFileRoute('/')({
  validateSearch: GamesSearchSchema,
  // Canonicalize the URL: an invalid or unknown value is dropped by the
  // round trip, and the redirect replaces the current history entry. A search
  // key must be mapped in both `toGameQuery` and `toGamesSearch`, or every
  // valid value of it is dropped too
  beforeLoad: ({ search, location }) => {
    const canonical = toGamesSearch(toGameQuery(search))
    if (!isCurrentSearchParams(canonical, location)) {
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
      .infiniteQuery(
        createGamesInfiniteQueryOptions({
          options: toGamesParams(gameQuery),
        }),
      )
      .catch(() => {
        // A failed fetch must not reject the loader: the page's `useSuspenseInfiniteQuery`
        // rethrows it to the nearest error boundary at render time
      })
  },
  component: GamesPage,
})
