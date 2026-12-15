import { describe, expect, it } from 'vitest'

import { isCurrentSearchParams, searchParamsOptions } from './search-params'

const { parseSearch, stringifySearch } = searchParamsOptions

describe('searchParamsOptions', () => {
  describe('parseSearch', () => {
    // No JSON layer: only the router's decoding converts a value, and only
    // when it reads back identically
    it.each([
      ['a word', '?search=zelda', 'zelda'],
      ['an integer', '?search=2048', 2048],
      ['true', '?search=true', true],
      ['false', '?search=false', false],
      ['a decimal with a trailing zero', '?search=1.50', '1.50'],
      ['an exponent', '?search=1e3', '1e3'],
      ['null', '?search=null', 'null'],
      ['leading zeros', '?search=007', '007'],
      ['a JSON-quoted value', '?search=%222048%22', '"2048"'],
      ['a JSON object', '?search=%7B%22a%22%3A1%7D', '{"a":1}'],
      ['an empty value', '?search=', ''],
    ])('decodes %s', (_, url, expected) => {
      expect(parseSearch(url)).toEqual({ search: expected })
    })

    it('decodes a repeated key as an array', () => {
      expect(parseSearch('?genre=action&genre=rpg')).toEqual({
        genre: ['action', 'rpg'],
      })
    })
  })

  describe('stringifySearch', () => {
    it.each([
      '?search=zelda',
      '?search=2048',
      '?search=true',
      '?search=1.50',
      '?search=1e3',
      '?search=null',
      '?search=007',
      '?search=%222048%22',
      '?genre=action&platform=pc&search=zelda+mario&sort=-rating',
    ])('round-trips %s unchanged', (url) => {
      expect(stringifySearch(parseSearch(url))).toBe(url)
    })

    it('writes a number-like string unquoted', () => {
      expect(stringifySearch({ search: '2048' })).toBe('?search=2048')
    })

    it('leaves out undefined keys', () => {
      expect(stringifySearch({ genre: undefined, search: 'zelda' })).toBe(
        '?search=zelda',
      )
    })

    it('is empty for no params', () => {
      expect(stringifySearch({})).toBe('')
    })
  })
})

describe('isCurrentSearchParams', () => {
  it('is true for the same params', () => {
    expect(
      isCurrentSearchParams(
        { genre: 'action', search: 'zelda' },
        { searchStr: '?genre=action&search=zelda' },
      ),
    ).toBe(true)
  })

  // The validated Search term is a string, the URL's `2048` reads as a number
  it('is true for a number-like term the URL holds unquoted', () => {
    expect(
      isCurrentSearchParams({ search: '2048' }, { searchStr: '?search=2048' }),
    ).toBe(true)
  })

  it('is true for no params and an empty search string', () => {
    expect(isCurrentSearchParams({}, { searchStr: '' })).toBe(true)
  })

  it.each([
    ['a different value', { search: 'mario' }],
    ['an extra key', { genre: 'action', search: 'zelda' }],
    ['no params', {}],
  ])('is false for %s', (_, search) => {
    expect(isCurrentSearchParams(search, { searchStr: '?search=zelda' })).toBe(
      false,
    )
  })

  // Key order is part of the URL: canonical URLs are written in one order
  it('is false for the same params in another order', () => {
    expect(
      isCurrentSearchParams(
        { search: 'zelda', genre: 'action' },
        { searchStr: '?genre=action&search=zelda' },
      ),
    ).toBe(false)
  })
})
