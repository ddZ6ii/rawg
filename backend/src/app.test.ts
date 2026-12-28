import type { HttpResponseResolver } from 'msw'
import { http, HttpResponse } from 'msw/http'
import supertest from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createApp } from './app.js'
import { RAWG_API_URLS } from './lib/rawg-client.js'
import { server } from './tests/msw/server.js'
import { countRequests } from './tests/utilities/count-requests.js'
import { createRawgGamesResponse } from './tests/utilities/fixtures.js'

// supertest connects from 127.0.0.1, which plays the nginx gateway. With 2
// trusted hops the XFF header nginx forwards is "<client>, <caddy>": the
// client is the second entry from the right.
const CADDY_IP = '10.0.0.254'

/** XFF header as nginx forwards it, optionally with a forged leftmost entry. */
function forwardedFor(clientIp: string, spoofedIp?: string) {
  return [spoofedIp, clientIp, CADDY_IP].filter(Boolean).join(', ')
}

describe('per-IP rate limit', () => {
  it('returns 429 with Retry-After once the limit is spent', async () => {
    const testApp = createApp({ perIpPerMin: 2 })

    await supertest(testApp).get('/games').expect(200)
    await supertest(testApp).get('/games').expect(200)
    const response = await supertest(testApp).get('/games')

    expect(response.status).toBe(429)
    expect(response.body).toStrictEqual({
      error: 'Too many requests, please try again later',
    })
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0)
    expect(Number(response.headers['retry-after'])).toBeLessThanOrEqual(60)
    expect(response.headers['ratelimit-policy']).toBeDefined()
  })

  it('keys the bucket on the client IP behind the trusted proxies', async () => {
    const testApp = createApp({ perIpPerMin: 1, trustProxyHops: 2 })

    const clientA = await supertest(testApp)
      .get('/games')
      .set('X-Forwarded-For', forwardedFor('10.0.0.1'))
    const clientB = await supertest(testApp)
      .get('/games')
      .set('X-Forwarded-For', forwardedFor('10.0.0.2'))

    expect(clientA.status).toBe(200)
    expect(clientB.status).toBe(200)
  })

  it('ignores a spoofed leftmost X-Forwarded-For entry', async () => {
    const testApp = createApp({ perIpPerMin: 1, trustProxyHops: 2 })

    const first = await supertest(testApp)
      .get('/games')
      .set('X-Forwarded-For', forwardedFor('10.0.0.1', '6.6.6.6'))
    const second = await supertest(testApp)
      .get('/games')
      .set('X-Forwarded-For', forwardedFor('10.0.0.1', '7.7.7.7'))

    expect(first.status).toBe(200)
    expect(second.status).toBe(429)
  })

  it('ignores X-Forwarded-For when no proxy is trusted', async () => {
    const testApp = createApp({ perIpPerMin: 1, trustProxyHops: 0 })

    const first = await supertest(testApp)
      .get('/games')
      .set('X-Forwarded-For', forwardedFor('10.0.0.1'))
    const second = await supertest(testApp)
      .get('/games')
      .set('X-Forwarded-For', forwardedFor('10.0.0.2'))

    expect(first.status).toBe(200)
    expect(second.status).toBe(429)
  })
})

describe('daily RAWG call cap', () => {
  it('returns 503 with Retry-After until UTC midnight once the cap is spent', async () => {
    const timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const testApp = createApp({ dailyCallCap: 1, now: () => timestamp })

    await supertest(testApp).get('/games?page=1').expect(200)
    const response = await supertest(testApp).get('/games?page=2')

    expect(response.status).toBe(503)
    expect(response.headers['retry-after']).toBe('30')
    expect(response.body).toStrictEqual({
      error: 'Daily upstream request limit reached, try again later',
    })
  })

  it('serves cached responses without RAWG calls once the cap is spent', async () => {
    const timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const testApp = createApp({ dailyCallCap: 1, now: () => timestamp })

    const countGamesRequests = countRequests(RAWG_API_URLS.games)

    await supertest(testApp).get('/games?page=1').expect(200)
    await supertest(testApp).get('/games?page=2').expect(503)
    await supertest(testApp).get('/games?page=1').expect(200)
    expect(countGamesRequests()).toBe(1)
  })

  it('does not spend the cap on a query rejected as invalid', async () => {
    const testApp = createApp({ dailyCallCap: 1 })

    //  Rejected by validation, before the quota is reached
    await supertest(testApp).get('/games?page=0').expect(400)

    await supertest(testApp).get('/games').expect(200)
  })

  it('shares one cap across all routes', async () => {
    const timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const testApp = createApp({ dailyCallCap: 2, now: () => timestamp })

    await supertest(testApp).get('/games').expect(200)
    await supertest(testApp).get('/genres').expect(200)
    const response = await supertest(testApp).get('/platforms')
    expect(response.status).toBe(503)
    expect(response.headers['retry-after']).toBe('30')
    expect(response.body).toStrictEqual({
      error: 'Daily upstream request limit reached, try again later',
    })
  })

  it('resets the daily cap at midnight', async () => {
    let timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const testApp = createApp({ dailyCallCap: 1, now: () => timestamp })

    await supertest(testApp).get('/games?page=1').expect(200)
    await supertest(testApp).get('/games?page=2').expect(503)

    timestamp = Date.UTC(2026, 0, 16) // Jan 16, 00:00 UTC

    await supertest(testApp).get('/games?page=2').expect(200)
  })
})

describe('daily RAWG call limit per IP', () => {
  const NOW = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC

  /** An app where each client gets one RAWG call a day, behind two proxies. */
  function createOneCallApp(options: Parameters<typeof createApp>[0] = {}) {
    return createApp({
      dailyCallCapPerIp: 1,
      now: () => NOW,
      trustProxyHops: 2,
      ...options,
    })
  }

  function getAs(
    clientIp: string,
    path: string,
    testApp: ReturnType<typeof createApp>,
  ) {
    return supertest(testApp)
      .get(path)
      .set('X-Forwarded-For', forwardedFor(clientIp))
  }

  it('returns 429 with Retry-After until UTC midnight, and still serves other clients', async () => {
    const testApp = createOneCallApp()

    await getAs('10.0.0.1', '/games?page=1', testApp).expect(200)
    const refused = await getAs('10.0.0.1', '/games?page=2', testApp)

    expect(refused.status).toBe(429)
    expect(refused.headers['retry-after']).toBe('30')
    expect(refused.body).toStrictEqual({
      error: 'Daily limit reached for this client, try again later',
    })
    await getAs('10.0.0.2', '/games?page=2', testApp).expect(200)
  })

  it('neither counts nor refuses cached responses', async () => {
    const testApp = createOneCallApp()

    await getAs('10.0.0.1', '/games?page=1', testApp).expect(200)

    // Client 2 reads client 1's cached page, then still has its own call
    await getAs('10.0.0.2', '/games?page=1', testApp).expect(200)
    await getAs('10.0.0.2', '/games?page=2', testApp).expect(200)

    // Client 1 has no call left, but the cache still answers
    await getAs('10.0.0.1', '/games?page=2', testApp).expect(200)
  })

  it('shares one limit across all routes', async () => {
    const testApp = createOneCallApp({ dailyCallCapPerIp: 2 })

    await getAs('10.0.0.1', '/games', testApp).expect(200)
    await getAs('10.0.0.1', '/genres', testApp).expect(200)
    await getAs('10.0.0.1', '/platforms', testApp).expect(429)
  })

  it('does not count a refused call against the daily cap', async () => {
    const testApp = createOneCallApp({ dailyCallCap: 2 })

    await getAs('10.0.0.1', '/games?page=1', testApp).expect(200)
    await getAs('10.0.0.1', '/games?page=2', testApp).expect(429)
    await getAs('10.0.0.1', '/games?page=3', testApp).expect(429)

    await getAs('10.0.0.2', '/games?page=2', testApp).expect(200)
  })

  it('shares one limit across an IPv6 /56 subnet', async () => {
    const testApp = createOneCallApp()

    await getAs('2001:db8:0:1::1', '/games?page=1', testApp).expect(200)

    await getAs('2001:db8:0:2::1', '/games?page=2', testApp).expect(429)
    await getAs('2001:db8:0:100::1', '/games?page=2', testApp).expect(200)
  })

  it('resets at UTC midnight', async () => {
    let timestamp = NOW
    const testApp = createOneCallApp({ now: () => timestamp })

    await getAs('10.0.0.1', '/games?page=1', testApp).expect(200)
    await getAs('10.0.0.1', '/games?page=2', testApp).expect(429)

    timestamp = Date.UTC(2026, 0, 16) // Jan 16, 00:00 UTC

    await getAs('10.0.0.1', '/games?page=2', testApp).expect(200)
  })
})

describe('error handling', () => {
  /** Calls `/games` on a new app, with RAWG answering through `resolver`. */
  function getGamesWhenRawg(resolver: HttpResponseResolver) {
    server.use(http.get(RAWG_API_URLS.games, resolver))
    return supertest(createApp()).get('/games')
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([401, 404, 503])(
    'relays a RAWG %i with a generic message',
    async (status) => {
      const response = await getGamesWhenRawg(() =>
        HttpResponse.json(null, { status }),
      )

      expect(response.status).toBe(status)
      expect(response.body).toStrictEqual({
        error: 'Upstream RAWG API request failed',
      })
    },
  )

  it('answers 502 when RAWG is unreachable', async () => {
    const response = await getGamesWhenRawg(() => HttpResponse.error())

    expect(response.status).toBe(502)
    expect(response.body).toStrictEqual({
      error: 'Upstream RAWG API request failed',
    })
  })

  it('answers 502 when the RAWG response fails validation', async () => {
    const response = await getGamesWhenRawg(() =>
      HttpResponse.json({ count: 'x' }),
    )

    expect(response.status).toBe(502)
    expect(response.body).toStrictEqual({
      error: 'Upstream RAWG API response failed validation',
    })
  })

  it.each(['next', 'previous'])(
    'answers 502 for a malformed %s URL',
    async (field) => {
      const response = await getGamesWhenRawg(() =>
        HttpResponse.json(createRawgGamesResponse({ [field]: 'garbage' })),
      )

      expect(response.status).toBe(502)
      expect(response.body).toStrictEqual({
        error: 'Upstream RAWG API response failed validation',
      })
    },
  )

  it('logs an unknown error and answers 500 without its details', async () => {
    const error = new Error('boom')
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    const testApp = createApp({
      now: () => {
        throw error
      },
    })

    const response = await supertest(testApp).get('/games')

    expect(response.status).toBe(500)
    expect(response.body).toStrictEqual({
      error: 'Internal server error',
    })
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(error)
  })
})
