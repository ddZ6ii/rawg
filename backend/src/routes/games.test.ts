import { http, HttpResponse } from 'msw/http'
import supertest from 'supertest'
import { describe, expect, it } from 'vitest'

import { createApp } from '../app.js'
import { RAWG_API_URLS } from '../lib/rawg-client.js'
import { server } from '../tests/msw/server.js'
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
    let rawgRequestCount = 0
    server.events.on('request:start', ({ request }) => {
      if (request.url.startsWith(RAWG_API_URLS.games)) rawgRequestCount++
    })

    const response = await supertest(testApp).get(`/games?${query}`)

    expect(response.status).toBe(400)
    expect(response.body).toStrictEqual({ error: 'Invalid query parameters' })
    expect(rawgRequestCount).toBe(0)
  })

  it('serves a second identical request from cache', async () => {
    const testApp = createApp()

    server.use(
      http.get(RAWG_API_URLS.games, () =>
        HttpResponse.json(createRawgGamesResponse()),
      ),
    )

    let gamesRequestCount = 0
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes(RAWG_API_URLS.games)) gamesRequestCount++
    })

    const response1 = await supertest(testApp).get('/games')
    const response2 = await supertest(testApp).get('/games')

    expect(response1.body).toStrictEqual(response2.body)
    expect(gamesRequestCount).toBe(1)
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
})
