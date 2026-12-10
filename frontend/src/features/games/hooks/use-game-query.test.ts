import { act } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GamesSearchSchema } from '@/features/games/schemas'
import { createPlatform, renderHookWithRouter } from '@/tests/utilities'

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
    expect(result.current.clearFilters).toBe(first.clearFilters)
  })

  // The router merges the raw URL params under the validated ones. If the
  // schema removed a rejected key instead of keeping it as `undefined`, the
  // raw value would come back. No `beforeLoad` here to clean the URL first
  it('ignores a rejected sort order instead of reading its raw value', async () => {
    const { result } = await renderGameQuery('/?sort=banana')

    expect(result.current.gameQuery.ordering).toBeNull()
  })

  // Search term is still in memory until #79
  it('keeps the same query when setSearch repeats the current term', async () => {
    const { result } = await renderGameQuery()

    act(() => {
      result.current.setSearch('zelda')
    })
    const before = result.current.gameQuery

    act(() => {
      result.current.setSearch('zelda')
    })

    expect(result.current.gameQuery).toBe(before)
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
