import supertest from 'supertest'
import { describe, expect, it } from 'vitest'

import { createApp } from './app.js'
import { RAWG_API_URLS } from './lib/rawg-client.js'
import { countRequests } from './tests/utilities/count-requests.js'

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
