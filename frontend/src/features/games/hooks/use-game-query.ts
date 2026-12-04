import { useCallback, useDeferredValue, useState } from 'react'

import type { GamesSortOrders, Genre, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games/types'

const EMPTY_GAME_QUERY: Readonly<GameQuery> = Object.freeze({
  genre: null,
  platform: null,
  search: null,
  ordering: null,
})

/**
 * Owns the games filter state (genre, platform, search, ordering).
 *
 * @returns
 * - `gameQuery`: the latest query, for controls that must reflect input
 *   immediately.
 * - `deferredGameQuery`: lags behind `gameQuery` while the matching data
 *   loads, for the grid and title so they keep showing previous results.
 * - `isPending`: `true` while `deferredGameQuery` hasn't caught up.
 * - Stable setters for each filter. Selecting the current genre again clears
 *   it.
 * - `clearFilters` resets genre and platform, keeping search and ordering.
 */
function useGameQuery() {
  const [gameQuery, setGameQuery] = useState<GameQuery>(EMPTY_GAME_QUERY)
  const deferredGameQuery = useDeferredValue(gameQuery)

  const selectGenre = useCallback((genre: Genre | null) => {
    setGameQuery((prev) => ({
      ...prev,
      genre: genre && genre.id !== prev.genre?.id ? genre : null,
    }))
  }, [])

  // Setters return `prev` when nothing changes, so re-selecting the current
  // value doesn't produce a new query (no transition, no scroll to top)
  const selectPlatform = useCallback((platform: Platform | null) => {
    setGameQuery((prev) =>
      platform?.id === prev.platform?.id ? prev : { ...prev, platform },
    )
  }, [])

  const selectSortOrder = useCallback((ordering: GamesSortOrders | null) => {
    setGameQuery((prev) =>
      ordering === prev.ordering ? prev : { ...prev, ordering },
    )
  }, [])

  const setSearch = useCallback((search: string | null) => {
    setGameQuery((prev) =>
      search === prev.search ? prev : { ...prev, search },
    )
  }, [])

  const clearFilters = useCallback(() => {
    setGameQuery((prev) =>
      prev.genre === null && prev.platform === null
        ? prev
        : {
            ...prev,
            genre: EMPTY_GAME_QUERY.genre,
            platform: EMPTY_GAME_QUERY.platform,
          },
    )
  }, [])

  return {
    clearFilters,
    deferredGameQuery,
    gameQuery,
    isPending: gameQuery !== deferredGameQuery,
    selectGenre,
    selectPlatform,
    selectSortOrder,
    setSearch,
  }
}

export { EMPTY_GAME_QUERY, useGameQuery }
