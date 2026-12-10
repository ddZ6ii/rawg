import { describe, expect, it } from 'vitest'

import { GamesSearchSchema } from './games-search.schema'

// The schema validates the index route's search params. Each field is
// fault-tolerant: an invalid value becomes absent instead of failing the parse.
describe('GamesSearchSchema', () => {
  describe('genre', () => {
    it.each(['action', 'role-playing-games-rpg', '3d'])(
      'keeps the valid slug %j',
      (genre) => {
        expect(GamesSearchSchema.parse({ genre })).toEqual({ genre })
      },
    )

    it('is absent when missing', () => {
      expect(GamesSearchSchema.parse({})).toEqual({})
    })

    it.each([
      ['with symbols', 'Bad!'],
      ['with uppercase letters', 'Action'],
      ['with spaces', 'role playing'],
      ['empty', ''],
    ])('drops a value %s', (_, genre) => {
      const search = GamesSearchSchema.parse({ genre })

      expect(search).toEqual({})
      expect(search).not.toHaveProperty('genre')
    })

    // The router parses search values as JSON: `?genre=42` arrives as a number
    it.each([
      ['a number', 42],
      ['an array', ['action', 'rpg']],
      ['an object', { slug: 'action' }],
      ['null', null],
    ])('drops %s', (_, genre) => {
      expect(GamesSearchSchema.parse({ genre })).toEqual({})
    })
  })
})
