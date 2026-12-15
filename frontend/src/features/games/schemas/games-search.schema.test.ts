import { describe, expect, it } from 'vitest'

import { GAMES_SEARCH_TERM_MAX_LENGTH, GAMES_SORT_ORDERS } from '@rawg/shared'

import { GamesSearchSchema } from './games-search.schema'

// The schema validates the index route's search params. Each field is
// fault-tolerant: an invalid value becomes `undefined` instead of failing the
// parse.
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
      // Kept as `undefined` so it overrides the raw value the router merges in
      expect(search).toHaveProperty('genre', undefined)
    })

    // The router's decoding turns `?genre=42` into a number (see
    // `searchParamsOptions`)
    it.each([
      ['a number', 42],
      ['an array', ['action', 'rpg']],
      ['an object', { slug: 'action' }],
      ['null', null],
    ])('drops %s', (_, genre) => {
      expect(GamesSearchSchema.parse({ genre })).toEqual({})
    })
  })

  describe('platform', () => {
    it.each(['pc', 'playstation', 'commodore-amiga', '3do'])(
      'keeps the valid slug %j',
      (platform) => {
        expect(GamesSearchSchema.parse({ platform })).toEqual({ platform })
      },
    )

    it('is absent when missing', () => {
      expect(GamesSearchSchema.parse({})).toEqual({})
    })

    it.each([
      ['with symbols', 'Bad!'],
      ['with uppercase letters', 'PC'],
      ['with spaces', 'play station'],
      ['empty', ''],
    ])('drops a value %s', (_, platform) => {
      const search = GamesSearchSchema.parse({ platform })

      expect(search).toEqual({})
      // Kept as `undefined` so it overrides the raw value the router merges in
      expect(search).toHaveProperty('platform', undefined)
    })

    it.each([
      ['a number', 1],
      ['an array', ['pc', 'xbox']],
      ['an object', { slug: 'pc' }],
      ['null', null],
    ])('drops %s', (_, platform) => {
      expect(GamesSearchSchema.parse({ platform })).toEqual({})
    })
  })

  describe('sort', () => {
    it.each(GAMES_SORT_ORDERS.flatMap((order) => [order, `-${order}`]))(
      'keeps the sort order %j',
      (sort) => {
        expect(GamesSearchSchema.parse({ sort })).toEqual({ sort })
      },
    )

    it('is absent when missing', () => {
      expect(GamesSearchSchema.parse({})).toEqual({})
    })

    it.each([
      ['an unknown order', 'banana'],
      ['a doubled direction', '--rating'],
      ['a wrong case', 'Rating'],
      ['padded', ' rating'],
      ['empty', ''],
      // The default (relevance) is the absence of `sort`, never a value
      ['the default option value', 'default'],
    ])('drops %s', (_, sort) => {
      const search = GamesSearchSchema.parse({ sort })

      expect(search).toEqual({})
      // Kept as `undefined` so it overrides the raw value the router merges in
      expect(search).toHaveProperty('sort', undefined)
    })

    it.each([
      ['a number', 42],
      ['an array', ['name', '-rating']],
      ['null', null],
    ])('drops %s', (_, sort) => {
      expect(GamesSearchSchema.parse({ sort })).toEqual({})
    })
  })

  describe('search', () => {
    it.each([
      'zelda',
      'the witcher 3',
      'a'.repeat(GAMES_SEARCH_TERM_MAX_LENGTH),
    ])('keeps the search term %j', (search) => {
      expect(GamesSearchSchema.parse({ search })).toEqual({ search })
    })

    it('is absent when missing', () => {
      expect(GamesSearchSchema.parse({})).toEqual({})
    })

    // Same rule as typing in the search box (`normalizeSearch`)
    it.each([
      ['trims', '  zelda  ', 'zelda'],
      ['collapses inner whitespace', 'the   witcher\t3', 'the witcher 3'],
      [
        'measures the length after trimming',
        ` ${'a'.repeat(GAMES_SEARCH_TERM_MAX_LENGTH)} `,
        'a'.repeat(GAMES_SEARCH_TERM_MAX_LENGTH),
      ],
    ])('%s', (_, search, expected) => {
      expect(GamesSearchSchema.parse({ search })).toEqual({ search: expected })
    })

    it.each([
      ['empty', ''],
      ['whitespace-only', ' \t '],
      ['too long', 'a'.repeat(GAMES_SEARCH_TERM_MAX_LENGTH + 1)],
    ])('drops a value %s', (_, search) => {
      const parsed = GamesSearchSchema.parse({ search })

      expect(parsed).toEqual({})
      // Kept as `undefined` so it overrides the raw value the router merges in
      expect(parsed).toHaveProperty('search', undefined)
    })

    // The router's decoding turns a hand-typed `?search=2048` into a number
    // and `?search=true` into a boolean (see `searchParamsOptions`), but each
    // is still a valid term
    it.each([
      [2048, '2048'],
      [0, '0'],
      [true, 'true'],
      [false, 'false'],
    ])('keeps %j as the term %j', (search, expected) => {
      expect(GamesSearchSchema.parse({ search })).toEqual({ search: expected })
    })

    it.each([
      ['an array', ['zelda', 'mario']],
      ['an object', { term: 'zelda' }],
      ['null', null],
    ])('drops %s', (_, search) => {
      expect(GamesSearchSchema.parse({ search })).toEqual({})
    })
  })

  describe('several fields', () => {
    it('keeps every valid field', () => {
      const search = {
        genre: 'action',
        platform: 'pc',
        search: 'zelda',
        sort: '-rating',
      }

      expect(GamesSearchSchema.parse(search)).toEqual(search)
    })

    // One bad value must not fail the whole parse and lose the other keys
    it.each([
      [
        'genre',
        { genre: 'Bad!', platform: 'pc', sort: 'name' },
        { platform: 'pc', sort: 'name' },
      ],
      [
        'platform',
        { genre: 'action', platform: 'Bad!', sort: 'name' },
        { genre: 'action', sort: 'name' },
      ],
      [
        'sort',
        { genre: 'action', platform: 'pc', sort: 'banana' },
        { genre: 'action', platform: 'pc' },
      ],
      [
        'search',
        { genre: 'action', search: 'a'.repeat(101), sort: 'name' },
        { genre: 'action', sort: 'name' },
      ],
    ])('drops only an invalid %s', (_, input, expected) => {
      expect(GamesSearchSchema.parse(input)).toEqual(expected)
    })
  })
})
