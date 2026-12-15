import {
  getRouteApi,
  type NavigateOptions,
  useRouter,
} from '@tanstack/react-router'
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react'

import type { GamesSortOrder, Genre, Platform } from '@rawg/shared'

import type { GameQuery, GameQueryActions } from '@/features/games/types'
import { toGameQuery, toGamesSearch } from '@/features/games/utilities'
import { isCurrentSearchParams } from '@/shared/utilities'

// Typed against the registered router without importing the route file, which
// would create a circular import (the route renders the page that uses this hook)
const gamesRoute = getRouteApi('/')

/**
 * Reads the Game query (genre, platform, search, sort order) from the URL and
 * exposes `actions` that write it back.
 *
 * @returns
 * - `gameQuery`: the latest query, for controls that must reflect input
 *   immediately.
 * - `deferredGameQuery`: lags behind `gameQuery` while the matching data
 *   loads, for the grid and title so they keep showing previous results.
 * - `isPending`: `true` while `deferredGameQuery` hasn't caught up.
 * - `actions`: one object with the same identity for the hook's lifetime, so
 *   memoized controls can take it or its members as props:
 *   - `selectGenre`, `selectPlatform`, `selectSortOrder`: `null` clears;
 *     each pushes a history entry.
 *   - `setSearch`: typed commits, one history entry per typing session (see
 *     docs/adr/0001-game-query-in-the-url.md).
 *   - `clearSearch`: removes the Search term in a new history entry and ends
 *     the typing session.
 *   - `clearFilters`: resets genre and platform, keeps search and sort order.
 *   - `clearFiltersAndSearch`: resets genre, platform and search in one new
 *     history entry, keeps the sort order and ends the typing session.
 * - `traversalKey`: changes on every Back/Forward. Used as the search box's
 *   `key`, so a history move resets its draft and drops a pending commit,
 *   even when the Search term is the same on both entries.
 */
export function useGameQuery() {
  const navigate = gamesRoute.useNavigate()
  const gamesSearch = gamesRoute.useSearch()
  const router = useRouter()

  // `useDeferredValue` compares by identity: a new object every render would
  // trigger a background render each time and make `isPending` flash `true`
  const gameQuery = useMemo(() => toGameQuery(gamesSearch), [gamesSearch])
  const deferredGameQuery = useDeferredValue(gameQuery)

  const isPending = gameQuery !== deferredGameQuery

  const [traversalKey, setTraversalKey] = useState(0)
  useEffect(
    () =>
      router.history.subscribe(({ action }) => {
        if (action.type === 'PUSH' || action.type === 'REPLACE') return
        // Back/Forward/Go: remounts the search box, dropping a pending draft
        setTraversalKey((key) => key + 1)
      }),
    [router],
  )

  // Applies `patch` to the Game query in the URL, through `toGamesSearch`.
  // URLs are canonical (see the route's `beforeLoad`), so an unchanged string
  // means an unchanged query: re-selecting the current value doesn't navigate,
  // rerun the loader or scroll to the top
  const updateGameQuery = useCallback(
    (patch: Partial<GameQuery>, options: NavigateOptions = {}) => {
      const { location } = router.state
      const next = toGamesSearch({ ...toGameQuery(location.search), ...patch })
      if (isCurrentSearchParams(next, location)) return
      void navigate({ search: next, ...options })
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
    (sortOrder: GamesSortOrder | null) => {
      updateGameQuery({ sortOrder })
    },
    [updateGameQuery],
  )

  const setSearch = useCallback(
    (search: string | null) => {
      const { location } = router.state
      const inTypingSession = location.state.typingSession === true
      updateGameQuery(
        { search },
        {
          replace: inTypingSession, // first commit pushes, later ones replace
          state: {
            typingSession: true, // so Back into this entry continues the session
          },
        },
      )
    },
    [router, updateGameQuery],
  )

  // A deliberate action, not a pause in typing: always pushes, and leaving
  // the history state empty ends the typing session
  const clearSearch = useCallback(() => {
    updateGameQuery({ search: null })
  }, [updateGameQuery])

  // Filters are genre and platform only (see GLOSSARY.md)
  const clearFilters = useCallback(() => {
    updateGameQuery({ genre: null, platform: null })
  }, [updateGameQuery])

  // Not `clearFilters` + `clearSearch`: two navigations would leave two entries
  const clearFiltersAndSearch = useCallback(() => {
    updateGameQuery({ genre: null, platform: null, search: null })
  }, [updateGameQuery])

  const actions = useMemo<GameQueryActions>(
    () => ({
      clearFilters,
      clearFiltersAndSearch,
      clearSearch,
      selectGenre,
      selectPlatform,
      selectSortOrder,
      setSearch,
    }),
    [
      clearFilters,
      clearFiltersAndSearch,
      clearSearch,
      selectGenre,
      selectPlatform,
      selectSortOrder,
      setSearch,
    ],
  )

  return {
    actions,
    deferredGameQuery,
    gameQuery,
    isPending,
    traversalKey,
  }
}
