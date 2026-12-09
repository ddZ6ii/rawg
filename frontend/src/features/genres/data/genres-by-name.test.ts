import { describe, expect, it } from 'vitest'

import { GenreSchema } from '@rawg/shared'

import { paginatedGenresByName } from './genres-by-name'

describe('paginatedGenresByName', () => {
  it('is sorted by name to match the ordering it seeds', () => {
    const names = paginatedGenresByName.results.map((genre) => genre.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it.each(paginatedGenresByName.results)('$slug is schema-valid', (genre) => {
    expect(GenreSchema.safeParse(genre).error).toBeUndefined()
  })

  it('contains unique slugs', () => {
    const slugs = paginatedGenresByName.results.map((genre) => genre.slug)
    const uniques = new Set(slugs)
    expect(uniques.size).toBe(slugs.length)
  })

  it('has a count matching its results', () => {
    expect(paginatedGenresByName.count).toBe(
      paginatedGenresByName.results.length,
    )
  })
})
