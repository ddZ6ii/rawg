import { describe, expect, it } from 'vitest'

import { parseEnv } from './config.js'

describe('parseEnv', () => {
  it('applies defaults when no var is set', () => {
    expect(parseEnv({})).toEqual({
      config: { dailyCallCap: 600, perIpPerMin: 60, trustProxyHops: 0 },
      port: 3000,
    })
  })

  it('coerces valid string values to numbers', () => {
    expect(
      parseEnv({
        PORT: '8080',
        RATE_LIMIT_PER_IP_PER_MIN: '30',
        RAWG_DAILY_CALL_CAP: '100',
        TRUST_PROXY_HOPS: '2',
      }),
    ).toEqual({
      config: { dailyCallCap: 100, perIpPerMin: 30, trustProxyHops: 2 },
      port: 8080,
    })
  })

  it('accepts 0 trusted proxy hops', () => {
    expect(parseEnv({ TRUST_PROXY_HOPS: '0' }).config.trustProxyHops).toBe(0)
  })

  it('ignores unrelated env vars', () => {
    expect(() => parseEnv({ NODE_ENV: 'production' })).not.toThrow()
  })

  it.each([
    ['PORT', 'abc'],
    ['PORT', '0'],
    ['PORT', '65536'],
    ['PORT', ''],
    ['RATE_LIMIT_PER_IP_PER_MIN', '0'],
    ['RATE_LIMIT_PER_IP_PER_MIN', '1.5'],
    ['RATE_LIMIT_PER_IP_PER_MIN', ''],
    ['RAWG_DAILY_CALL_CAP', '-1'],
    ['RAWG_DAILY_CALL_CAP', 'abc'],
    ['TRUST_PROXY_HOPS', '-1'],
    ['TRUST_PROXY_HOPS', '1.5'],
  ])('throws naming %s when it is %j', (name, value) => {
    expect(() => parseEnv({ [name]: value })).toThrow(name)
  })

  it('reports every invalid var at once', () => {
    expect(() => parseEnv({ PORT: 'abc', RAWG_DAILY_CALL_CAP: '0' })).toThrow(
      /PORT[\s\S]*RAWG_DAILY_CALL_CAP/,
    )
  })
})
