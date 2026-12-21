import { describe, expect, it } from 'vitest'

import { toCacheKey } from './cache.js'

describe('toCacheKey', () => {
  it('builds the same key for the same params in a different order', () => {
    const key1 = toCacheKey('/games', { page: 2, ordering: 'name' })
    const key2 = toCacheKey('/games', { ordering: 'name', page: 2 })

    expect(key1).toBe(key2)
  })

  it('builds different keys for the same params on different paths', () => {
    const gamesKey = toCacheKey('/games', { page: 2 })
    const genresKey = toCacheKey('/genres', { page: 2 })

    expect(gamesKey).not.toBe(genresKey)
  })
})
