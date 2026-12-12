import { act, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GamesSearchSchema } from '@/features/games/schemas'
import { createPlatform, renderHookWithRouter, settle } from '@/tests/utilities'

import { useGameQuery } from './use-game-query'

// Selection, URL sync and pending state are covered by the route tests
// (routes/-index.test.tsx). These cover what the route tests can't observe:
// setter identity, and setters that must not navigate or produce a new query.

const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })

function renderGameQuery(url = '/') {
  return renderHookWithRouter(() => useGameQuery(), {
    url,
    validateSearch: GamesSearchSchema,
  })
}

describe('useGameQuery', () => {
  // Memoized controls (GenreList, SelectPlatform, SortMenu, SortSelector)
  // re-render needlessly if a setter changes identity
  it('returns stable setters across renders and navigations', async () => {
    const { result, router } = await renderGameQuery()
    const first = result.current

    act(() => {
      result.current.setSearch('zelda')
    })
    await act(() => router.navigate({ to: '/', search: { genre: 'action' } }))

    expect(result.current.selectGenre).toBe(first.selectGenre)
    expect(result.current.selectPlatform).toBe(first.selectPlatform)
    expect(result.current.selectSortOrder).toBe(first.selectSortOrder)
    expect(result.current.setSearch).toBe(first.setSearch)
    expect(result.current.clearSearch).toBe(first.clearSearch)
    expect(result.current.clearFilters).toBe(first.clearFilters)
  })

  // The router merges the raw URL params under the validated ones. If the
  // schema removed a rejected key instead of keeping it as `undefined`, the
  // raw value would come back. No `beforeLoad` here to clean the URL first
  it('ignores a rejected sort order instead of reading its raw value', async () => {
    const { result } = await renderGameQuery('/?sort=banana')

    expect(result.current.gameQuery.sortOrder).toBeNull()
  })

  // One history entry per typing session: the first commit pushes, later
  // commits replace it, so Back returns to the view before typing without
  // walking through every pause
  describe('search history', () => {
    it('writes the first search term in a new history entry', async () => {
      const { result, router } = await renderGameQuery('/?genre=action')

      act(() => {
        result.current.setSearch('zelda')
      })

      await waitFor(() => {
        expect(router.state.location.search).toEqual({
          genre: 'action',
          search: 'zelda',
        })
      })
      expect(router.history.length).toBe(2)
      expect(result.current.gameQuery.search).toBe('zelda')
    })

    it('replaces that entry on later commits of the same session', async () => {
      const { result, router } = await renderGameQuery('/')

      act(() => {
        result.current.setSearch('zel')
      })
      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'zel' })
      })
      act(() => {
        result.current.setSearch('zelda')
      })

      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'zelda' })
      })
      expect(router.history.length).toBe(2)
    })

    it('starts a new session after another navigation', async () => {
      const { result, router } = await renderGameQuery('/')

      act(() => {
        result.current.setSearch('zelda')
      })
      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'zelda' })
      })
      act(() => {
        result.current.selectSortOrder('name')
      })
      await waitFor(() => {
        expect(router.history.length).toBe(3)
      })
      act(() => {
        result.current.setSearch('mario')
      })

      await waitFor(() => {
        expect(router.state.location.search).toEqual({
          search: 'mario',
          sort: 'name',
        })
      })
      expect(router.history.length).toBe(4)
    })

    // Erasing the term by typing is a typed commit: it follows the session
    // rule like any other
    it('removes an erased search term in a new history entry', async () => {
      const { result, router } = await renderGameQuery('/?search=zelda')

      act(() => {
        result.current.setSearch(null)
      })

      await waitFor(() => {
        expect(router.state.location.searchStr).toBe('')
      })
      expect(router.history.length).toBe(2)
      expect(result.current.gameQuery.search).toBeNull()
    })

    it('replaces the entry when the term is erased within a session', async () => {
      const { result, router } = await renderGameQuery('/')

      act(() => {
        result.current.setSearch('zelda')
      })
      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'zelda' })
      })
      act(() => {
        result.current.setSearch(null)
      })

      await waitFor(() => {
        expect(router.state.location.searchStr).toBe('')
      })
      expect(router.history.length).toBe(2)
    })
  })

  // "Clear search" is a deliberate action, not a pause in typing: it always
  // pushes and ends the typing session, so Back recovers the cleared term
  describe('clearSearch', () => {
    it('removes the search term in a new history entry', async () => {
      const { result, router } = await renderGameQuery('/?search=zelda')

      act(() => {
        result.current.clearSearch()
      })

      await waitFor(() => {
        expect(router.state.location.searchStr).toBe('')
      })
      expect(router.history.length).toBe(2)
      expect(result.current.gameQuery.search).toBeNull()
    })

    it('pushes even within a typing session', async () => {
      const { result, router } = await renderGameQuery('/')

      act(() => {
        result.current.setSearch('zelda')
      })
      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'zelda' })
      })
      act(() => {
        result.current.clearSearch()
      })

      await waitFor(() => {
        expect(router.state.location.searchStr).toBe('')
      })
      expect(router.history.length).toBe(3)
    })

    it('ends the typing session: the next commit pushes', async () => {
      const { result, router } = await renderGameQuery('/')

      act(() => {
        result.current.setSearch('zelda')
      })
      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'zelda' })
      })
      act(() => {
        result.current.clearSearch()
      })
      await waitFor(() => {
        expect(router.history.length).toBe(3)
      })
      act(() => {
        result.current.setSearch('mario')
      })

      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'mario' })
      })
      expect(router.history.length).toBe(4)
    })

    // The button shows as soon as there is a draft, even before any commit
    it('does not navigate when there is no search term in the URL', async () => {
      const { result, router } = await renderGameQuery('/?genre=action')
      const location = router.history.location

      act(() => {
        result.current.clearSearch()
      })
      await settle()

      expect(router.history.location).toBe(location)
      expect(router.history.length).toBe(1)
    })
  })

  it('keeps the same query and does not navigate when setSearch repeats the current term', async () => {
    const { result, router } = await renderGameQuery('/?search=zelda')
    const before = result.current.gameQuery
    const location = router.history.location

    act(() => {
      result.current.setSearch('zelda')
    })
    await settle()

    expect(result.current.gameQuery).toBe(before)
    expect(router.history.location).toBe(location)
  })

  // Pickers pass a fresh object for the same platform: compare by value
  it('does not navigate when re-selecting the current platform', async () => {
    const { result, router } = await renderGameQuery('/?platform=pc')
    const location = router.history.location

    act(() => {
      result.current.selectPlatform({ ...pc })
    })
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

    expect(router.history.location).toBe(location)
    expect(router.history.length).toBe(1)
  })

  it('does not navigate when re-selecting the current sort order', async () => {
    const { result, router } = await renderGameQuery('/?sort=name')
    const location = router.history.location

    act(() => {
      result.current.selectSortOrder('name')
    })
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

    expect(router.history.location).toBe(location)
    expect(router.history.length).toBe(1)
  })

  it('does not navigate when re-selecting relevance with no sort order set', async () => {
    const { result, router } = await renderGameQuery('/')
    const location = router.history.location

    act(() => {
      result.current.selectSortOrder(null)
      result.current.selectPlatform(null)
    })
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

    expect(router.history.location).toBe(location)
    expect(router.history.length).toBe(1)
  })

  it('keeps the same query and does not navigate when clearing with no filter active', async () => {
    const { result, router } = await renderGameQuery()
    const before = result.current.gameQuery

    act(() => {
      result.current.clearFilters()
    })

    expect(result.current.gameQuery).toBe(before)
    expect(router.history.length).toBe(1)
  })
})
