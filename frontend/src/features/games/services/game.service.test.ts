import { describe, expect, it, vi } from 'vitest'

import { GameSchema, InvalidInputError } from '@rawg/shared'

import { createGame, toPaginatedResponse } from '@/tests/utilities'

import { createGamesInfiniteQueryOptions } from './game.service'

const { getAllMock } = vi.hoisted(() => ({ getAllMock: vi.fn() }))

vi.mock('@/shared/services', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/services')>()),
  createHttpService: () => ({ getAll: getAllMock }),
}))

const games = [
  createGame({ id: 1, name: 'Portal 2' }),
  createGame({ id: 2, name: 'Hades' }),
]

const paginatedResponse = toPaginatedResponse(games)
const infinitePaginatedResponse = {
  pages: [paginatedResponse],
  pageParams: [1],
}

describe('createGamesInfiniteQueryOptions', () => {
  it('builds a queryKey without params when none are provided', () => {
    const options = createGamesInfiniteQueryOptions()
    expect(options.queryKey).toEqual(['games'])
  })

  it('includes params in the queryKey when provided', () => {
    const options = createGamesInfiniteQueryOptions({
      options: { genres: '4' },
    })
    expect(options.queryKey).toEqual(['games', { genres: '4' }])
  })

  it('throws InvalidInputError for invalid options', () => {
    expect(() =>
      createGamesInfiniteQueryOptions({
        options: { genres: 123 as unknown as string },
      }),
    ).toThrow(InvalidInputError)
  })

  it('returns every loaded page by default', () => {
    const options = createGamesInfiniteQueryOptions()
    expect(options.select?.(infinitePaginatedResponse)).toEqual(
      infinitePaginatedResponse,
    )
  })

  it('starts at page 1', () => {
    expect(createGamesInfiniteQueryOptions().initialPageParam).toBe(1)
  })

  it('requests the next page while the last one has a `next` link', () => {
    const { getNextPageParam } = createGamesInfiniteQueryOptions()
    const lastPage = { ...paginatedResponse, next: '/api/games?page=3' }

    expect(getNextPageParam(lastPage, [lastPage], 2, [1, 2])).toBe(3)
  })

  it('stops after the last page', () => {
    const { getNextPageParam } = createGamesInfiniteQueryOptions()
    const lastPage = { ...paginatedResponse, next: null }

    expect(getNextPageParam(lastPage, [lastPage], 2, [1, 2])).toBeUndefined()
  })

  it('fetches the requested page with the parsed params', async () => {
    getAllMock.mockResolvedValue(paginatedResponse)
    const { queryFn } = createGamesInfiniteQueryOptions({
      options: { genres: '4' },
    })
    const signal = new AbortController().signal

    await queryFn?.({ pageParam: 2, signal } as Parameters<
      NonNullable<typeof queryFn>
    >[0])

    expect(getAllMock).toHaveBeenCalledWith({
      schema: GameSchema,
      signal,
      pageParam: 2,
      params: { genres: '4' },
    })
  })

  it('applies a custom select function', () => {
    const options = createGamesInfiniteQueryOptions({
      select: (data) => data.pages.flatMap((page) => page.results).length,
    })
    expect(options.select?.(infinitePaginatedResponse)).toBe(games.length)
  })
})
