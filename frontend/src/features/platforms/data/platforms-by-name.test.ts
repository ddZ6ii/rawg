import { describe, expect, it } from 'vitest'

import { PlatformSchema } from '@rawg/shared'

import { paginatedPlatformsByName } from './platforms-by-name'

describe('paginatedPlatformsByName', () => {
  it('is sorted by name to match the ordering it seeds', () => {
    const names = paginatedPlatformsByName.results.map(
      (platform) => platform.name,
    )
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it.each(paginatedPlatformsByName.results)(
    '$slug is schema-valid',
    (platform) => {
      expect(PlatformSchema.safeParse(platform).error).toBeUndefined()
    },
  )

  it('contains unique slugs', () => {
    const slugs = paginatedPlatformsByName.results.map(
      (platform) => platform.slug,
    )
    const uniques = new Set(slugs)
    expect(uniques.size).toBe(slugs.length)
  })

  it('has a count matching its results', () => {
    expect(paginatedPlatformsByName.count).toBe(
      paginatedPlatformsByName.results.length,
    )
  })
})
