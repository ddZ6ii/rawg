import { getRouteApi, useRouter } from '@tanstack/react-router'
import { useCallback, useDeferredValue, useMemo, useState } from 'react'

import type { GamesSortOrders, Genre, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games/types'
import { EMPTY_GAME_QUERY, toGameQuery } from '@/features/games/utilities'

// Typed against the registered router without importing the route file, which
// would create a circular import (the route renders the page that uses this hook)
const gamesRoute = getRouteApi('/')

const { genre: _, ...EMPTY_LOCAL_GAME_QUERY } = EMPTY_GAME_QUERY

type LocalGameQuery = Omit<GameQuery, 'genre'>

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
  const router = useRouter()
  const search = gamesRoute.useSearch()

  // TODO: platform, search and ordering still live in local state. Move them
  // to URL search params like `genre`, then remove this state.
  const [local, setLocal] = useState<LocalGameQuery>(EMPTY_LOCAL_GAME_QUERY)

  const { genre } = toGameQuery(search)
  const gameQuery = useMemo<GameQuery>(
    () => ({ ...local, genre }),
    [local, genre],
  )

  const deferredGameQuery = useDeferredValue(gameQuery)

  const isPending = gameQuery !== deferredGameQuery

  const selectGenre = useCallback(
    (genre: Genre | null) => {
      const slug = genre?.slug
      if (router.state.location.search.genre === slug) return // no navigation → no load, no scroll
      void navigate({
        search: (prev) => ({ ...prev, genre: slug }),
      })
    },
    [navigate, router],
  )

  // Setters return `prev` when nothing changes, so re-selecting the current
  // value doesn't produce a new query (no transition, no scroll to top)
  const selectPlatform = useCallback((platform: Platform | null) => {
    setLocal((prev) =>
      platform?.id === prev.platform?.id ? prev : { ...prev, platform },
    )
  }, [])

  const selectSortOrder = useCallback((ordering: GamesSortOrders | null) => {
    setLocal((prev) =>
      ordering === prev.ordering ? prev : { ...prev, ordering },
    )
  }, [])

  const setSearch = useCallback((search: string | null) => {
    setLocal((prev) => (search === prev.search ? prev : { ...prev, search }))
  }, [])

  const clearFilters = useCallback(() => {
    setLocal((prev) =>
      prev.platform === null
        ? prev
        : {
            ...prev,
            platform: EMPTY_GAME_QUERY.platform,
          },
    )
    if (!router.state.location.search.genre) return
    void navigate({
      search: (prev) => ({ ...prev, genre: undefined }),
    })
  }, [navigate, router])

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
