import { describe, expect, it } from 'vitest'

import { createGenre, createPlatform } from '@/tests/utilities'

import { toGameQuery } from './to-game-query'

const action = createGenre({ id: 4, name: 'Action', slug: 'action' })
const rpg = createGenre({ id: 5, name: 'RPG', slug: 'role-playing-games-rpg' })
const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })
const playstation = createPlatform({
  id: 2,
  name: 'PlayStation',
  slug: 'playstation',
})

const lists = { genres: [action, rpg], platforms: [pc, playstation] }

describe('toGameQuery', () => {
  it('gives the default game query for an empty search', () => {
    expect(toGameQuery({}, lists)).toEqual({
      genre: null,
      platform: null,
      search: null,
      ordering: null,
    })
  })

  it('resolves every URL key at once', () => {
    expect(
      toGameQuery(
        {
          genre: 'role-playing-games-rpg',
          platform: 'playstation',
          search: 'zelda',
          sort: '-rating',
        },
        lists,
      ),
    ).toEqual({
      genre: rpg,
      platform: playstation,
      search: 'zelda',
      ordering: '-rating',
    })
  })

  describe('genre', () => {
    it('resolves the genre slug to the full genre', () => {
      expect(toGameQuery({ genre: 'role-playing-games-rpg' }, lists)).toEqual({
        genre: rpg,
        platform: null,
        search: null,
        ordering: null,
      })
    })

    it('drops a genre slug missing from the genre list', () => {
      expect(toGameQuery({ genre: 'unknown' }, lists).genre).toBeNull()
    })

    it('drops the genre while the genre list is empty', () => {
      expect(
        toGameQuery({ genre: 'action' }, { ...lists, genres: [] }).genre,
      ).toBeNull()
    })
  })

  describe('platform', () => {
    it('resolves the platform slug to the full platform', () => {
      expect(toGameQuery({ platform: 'playstation' }, lists)).toEqual({
        genre: null,
        platform: playstation,
        search: null,
        ordering: null,
      })
    })

    it('drops a platform slug missing from the platform list', () => {
      expect(toGameQuery({ platform: 'unknown' }, lists).platform).toBeNull()
    })

    it('drops the platform while the platform list is empty', () => {
      expect(
        toGameQuery({ platform: 'pc' }, { ...lists, platforms: [] }).platform,
      ).toBeNull()
    })

    it('keeps the platform when the genre slug is unknown', () => {
      expect(toGameQuery({ genre: 'unknown', platform: 'pc' }, lists)).toEqual({
        genre: null,
        platform: pc,
        search: null,
        ordering: null,
      })
    })
  })

  describe('sort', () => {
    it.each(['name', '-rating', '-released'] as const)(
      'reads the sort order %j as the ordering',
      (sort) => {
        expect(toGameQuery({ sort }, lists).ordering).toBe(sort)
      },
    )
  })

  // The schema already normalized the term: it is read as is
  describe('search', () => {
    it('reads the search term', () => {
      expect(toGameQuery({ search: 'the witcher 3' }, lists).search).toBe(
        'the witcher 3',
      )
    })

    it('gives no search term when it is missing', () => {
      expect(toGameQuery({ genre: 'action' }, lists).search).toBeNull()
    })
  })

  // Without `lists`, slugs resolve against the static snapshots
  it('resolves slugs against the static snapshots by default', () => {
    const gameQuery = toGameQuery({ genre: 'action', platform: 'playstation' })

    expect(gameQuery.genre).toMatchObject({ id: 4, slug: 'action' })
    expect(gameQuery.platform).toMatchObject({ id: 2, slug: 'playstation' })
  })
})
