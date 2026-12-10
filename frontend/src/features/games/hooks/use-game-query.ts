import {
  defaultStringifySearch,
  getRouteApi,
  useRouter,
} from '@tanstack/react-router'
import { useCallback, useDeferredValue, useMemo, useState } from 'react'

import type { GamesSortOrders, Genre, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games/types'
import {
  EMPTY_GAME_QUERY,
  toGameQuery,
  toGamesSearch,
} from '@/features/games/utilities'

// Typed against the registered router without importing the route file, which
// would create a circular import (the route renders the page that uses this hook)
const gamesRoute = getRouteApi('/')

/**
 * Owns the games filter state (genre, platform, search, ordering).
 *
 * @returns
 * - `gameQuery`: the latest query, for controls that must reflect input
 *   immediately.
 * - `deferredGameQuery`: lags behind `gameQuery` while the matching data
 *   loads, for the grid and title so they keep showing previous results.
 * - `isPending`: `true` while `deferredGameQuery` hasn't caught up.
 * - Stable setters for each filter. Selecting a genre always sets it;
 *   `null` clears it.
 * - `clearFilters` resets genre and platform, keeping search and ordering.
 */
export function useGameQuery() {
  const navigate = gamesRoute.useNavigate()
  const gamesSearch = gamesRoute.useSearch()
  const router = useRouter()

  // TODO(#79): move the Search term to the URL, then remove this state
  const [search, setSearch] = useState<string | null>(EMPTY_GAME_QUERY.search)

  const { genre, ordering, platform } = toGameQuery(gamesSearch)
  const gameQuery = useMemo<GameQuery>(
    () => ({ genre, platform, search, ordering }),
    [genre, platform, search, ordering],
  )

  const deferredGameQuery = useDeferredValue(gameQuery)

  const isPending = gameQuery !== deferredGameQuery

  // Applies `patch` to the Game query in the URL, through `toGamesSearch`.
  // URLs are canonical (see the route's `beforeLoad`), so an unchanged string
  // means an unchanged query: re-selecting the current value doesn't navigate,
  // rerun the loader or scroll to the top
  const updateGameQuery = useCallback(
    (patch: Partial<Omit<GameQuery, 'search'>>) => {
      const { location } = router.state
      const next = toGamesSearch({ ...toGameQuery(location.search), ...patch })
      if (defaultStringifySearch(next) === location.searchStr) return
      void navigate({ search: next })
    },
    [navigate, router],
  )

  const selectGenre = useCallback(
    (genre: Genre | null) => {
      updateGameQuery({ genre })
    },
    [updateGameQuery],
  )

  const selectPlatform = useCallback(
    (platform: Platform | null) => {
      updateGameQuery({ platform })
    },
    [updateGameQuery],
  )

  const selectSortOrder = useCallback(
    (ordering: GamesSortOrders | null) => {
      updateGameQuery({ ordering })
    },
    [updateGameQuery],
  )

  // Filters are genre and platform only (see GLOSSARY.md)
  const clearFilters = useCallback(() => {
    updateGameQuery({ genre: null, platform: null })
  }, [updateGameQuery])

  return {
    clearFilters,
    deferredGameQuery,
    gameQuery,
    isPending,
    selectGenre,
    selectPlatform,
    selectSortOrder,
    setSearch,
  }
}
