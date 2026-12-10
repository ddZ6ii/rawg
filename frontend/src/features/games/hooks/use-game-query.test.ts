import { act } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GamesSearchSchema } from '@/features/games/schemas'
import { createPlatform, renderHookWithRouter } from '@/tests/utilities'

import { useGameQuery } from './use-game-query'

// Genre selection, URL sync and pending state are covered by the route tests
// (routes/-index.test.tsx). These cover what the route tests can't observe:
// setter identity and setters that must not produce a new query.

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

  // TODO: becomes a URL test (no navigation) as each field moves to the URL
  it('keeps the same query when a setter repeats the current value', async () => {
    const { result } = await renderGameQuery()

    act(() => {
      result.current.selectPlatform(pc)
      result.current.selectSortOrder('name')
      result.current.setSearch('zelda')
    })
    const before = result.current.gameQuery

    act(() => {
      result.current.selectPlatform({ ...pc })
      result.current.selectSortOrder('name')
      result.current.setSearch('zelda')
    })

    expect(result.current.gameQuery).toBe(before)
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
