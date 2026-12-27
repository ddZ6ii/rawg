import { delay } from 'msw'
import { http, HttpResponse } from 'msw/http'
import supertest from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createApp } from '../app.js'
import { cache } from '../lib/cache.js'
import { RAWG_API_URLS } from '../lib/rawg-client.js'
import { server } from '../tests/msw/server.js'
import { countRequests } from '../tests/utilities/count-requests.js'
import {
  createRawgGamesResponse,
  TEST_API_KEY,
} from '../tests/utilities/fixtures.js'

describe('GET /games', () => {
  it('adds the API key to the outgoing request', async () => {
    const testApp = createApp()
    let rawgUrl: URL | undefined

    server.use(
      http.get(RAWG_API_URLS.games, ({ request }) => {
        rawgUrl = new URL(request.url)
        return HttpResponse.json(createRawgGamesResponse())
      }),
    )

    const response = await supertest(testApp).get('/games')

    expect(response.status).toBe(200)
    expect(rawgUrl?.searchParams.get('key')).toBe(TEST_API_KEY)
  })

  it('strips the API key from next and previous from the RAWG response', async () => {
    const testApp = createApp()

    server.use(
      http.get(RAWG_API_URLS.games, () =>
        HttpResponse.json(
          createRawgGamesResponse({
            next: `${RAWG_API_URLS.games}?key=${TEST_API_KEY}&page=3`,
            previous: `${RAWG_API_URLS.games}?key=${TEST_API_KEY}&page=1`,
          }),
        ),
      ),
    )

    const response = await supertest(testApp).get('/games?page=2')

    const { next, previous } = response.body as ReturnType<
      typeof createRawgGamesResponse
    >

    expect(next).toBe(`${RAWG_API_URLS.games}?page=3`)
    expect(previous).toBe(`${RAWG_API_URLS.games}?page=1`)
  })

  it('forwards page and page_size to RAWG', async () => {
    const testApp = createApp()
    let rawgUrl: URL | undefined

    server.use(
      http.get(RAWG_API_URLS.games, ({ request }) => {
        rawgUrl = new URL(request.url)
        return HttpResponse.json(createRawgGamesResponse())
      }),
    )

    const response = await supertest(testApp).get('/games?page=2&page_size=24')

    expect(response.status).toBe(200)
    expect(rawgUrl?.searchParams.get('page')).toBe('2')
    expect(rawgUrl?.searchParams.get('page_size')).toBe('24')
  })

  it.each([
    'page=0',
    'page=1.5',
    'page=abc',
    'page_size=0',
    'page_size=41',
    'page_size=1.5',
  ])('rejects %s with a 400 without calling RAWG', async (query) => {
    const testApp = createApp()
    const rawgRequestCount = countRequests(RAWG_API_URLS.games)

    const response = await supertest(testApp).get(`/games?${query}`)

    expect(response.status).toBe(400)
    expect(response.body).toStrictEqual({ error: 'Invalid query parameters' })
    expect(rawgRequestCount()).toBe(0)
    expect(cache.size).toBe(0)
  })

  it('serves a second identical request from cache', async () => {
    const testApp = createApp()

    server.use(
      http.get(RAWG_API_URLS.games, () =>
        HttpResponse.json(createRawgGamesResponse()),
      ),
    )

    const gamesRequestCount = countRequests(RAWG_API_URLS.games)

    const response1 = await supertest(testApp).get('/games')
    const response2 = await supertest(testApp).get('/games')

    expect(response1.body).toStrictEqual(response2.body)
    expect(gamesRequestCount()).toBe(1)
  })

  it('serves the same params in a different order from cache', async () => {
    const testApp = createApp()
    const rawgRequestCount = countRequests(RAWG_API_URLS.games)

    const response1 = await supertest(testApp).get(
      '/games?page=2&ordering=name',
    )
    const response2 = await supertest(testApp).get(
      '/games?ordering=name&page=2',
    )

    expect(response2.status).toBe(200)
    expect(response2.body).toStrictEqual(response1.body)
    expect(rawgRequestCount()).toBe(1)
  })

  it('serves a differently formatted number from cache', async () => {
    const testApp = createApp()
    const rawgRequestCount = countRequests(RAWG_API_URLS.games)

    const response1 = await supertest(testApp).get('/games?page=2')
    const response2 = await supertest(testApp).get('/games?page=02')

    expect(response2.status).toBe(200)
    expect(response2.body).toStrictEqual(response1.body)
    expect(rawgRequestCount()).toBe(1)
  })

  it('ignores unknown params when caching', async () => {
    const testApp = createApp()
    const rawgRequestCount = countRequests(RAWG_API_URLS.games)

    const response1 = await supertest(testApp).get('/games?page=2')
    const response2 = await supertest(testApp).get('/games?page=2&x=1')

    expect(response2.status).toBe(200)
    expect(response2.body).toStrictEqual(response1.body)
    expect(rawgRequestCount()).toBe(1)
  })

  it('calls RAWG again for different params', async () => {
    const testApp = createApp()
    const rawgRequestCount = countRequests(RAWG_API_URLS.games)

    await supertest(testApp).get('/games?page=2')
    const response = await supertest(testApp).get('/games?page=3')

    expect(response.status).toBe(200)
    expect(rawgRequestCount()).toBe(2)
  })

  it('relays a RAWG server error as an upstream error', async () => {
    const testApp = createApp()

    server.use(
      http.get(RAWG_API_URLS.games, () =>
        HttpResponse.json(null, { status: 503 }),
      ),
    )

    const response = await supertest(testApp).get('/games')

    expect(response.status).toBe(503)
    expect(response.body).toStrictEqual({
      error: 'Upstream RAWG API request failed',
    })
  })

  describe('RAWG call deadline', () => {
    // Shrunk so the tests don't wait for the real deadline
    function shrinkDeadline(ms: number) {
      const timeout = AbortSignal.timeout.bind(AbortSignal)
      return vi
        .spyOn(AbortSignal, 'timeout')
        .mockImplementation(() => timeout(ms))
    }

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('answers 504 when RAWG does not respond in time', async () => {
      const deadline = shrinkDeadline(20)
      server.use(
        http.get(RAWG_API_URLS.games, async () => {
          await delay(200)
          return HttpResponse.json(createRawgGamesResponse())
        }),
      )

      const response = await supertest(createApp()).get('/games')

      expect(response.status).toBe(504)
      expect(response.body).toStrictEqual({
        error: 'Upstream RAWG API request timed out',
      })
      expect(cache.size).toBe(0)
      expect(deadline).toHaveBeenCalledExactlyOnceWith(10_000)
    })

    it('answers 504 when RAWG keeps sending data past the deadline', async () => {
      shrinkDeadline(100)
      const body = JSON.stringify(createRawgGamesResponse())
      const chunkSize = Math.ceil(body.length / 20)
      server.use(
        http.get(RAWG_API_URLS.games, () => {
          // 20 chunks, 20 ms apart: never idle for long, 400 ms in total
          const stream = new ReadableStream<Uint8Array>({
            async start(controller) {
              for (let i = 0; i < body.length; i += chunkSize) {
                controller.enqueue(
                  new TextEncoder().encode(body.slice(i, i + chunkSize)),
                )
                await delay(20)
              }
              controller.close()
            },
          })
          return new HttpResponse(stream, {
            headers: { 'Content-Type': 'application/json' },
          })
        }),
      )

      const response = await supertest(createApp()).get('/games')

      expect(response.status).toBe(504)
      expect(cache.size).toBe(0)
    })
  })
})
