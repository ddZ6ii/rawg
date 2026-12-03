import { describe, expect, it } from 'vitest'

import { paginatedGenresByName } from './genres-by-name'

describe('paginatedGenresByName', () => {
  it('is sorted by name to match the ordering it seeds', () => {
    const names = paginatedGenresByName.results.map((g) => g.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })
  it('has a count matching its results', () => {
    expect(paginatedGenresByName.count).toBe(
      paginatedGenresByName.results.length,
    )
  })
})
