import { describe, expect, it } from 'vitest'

import { parseEnv } from './config.js'

// The only var without a default
const REQUIRED_ENV = { RAWG_API_KEY: 'test-key' }

describe('parseEnv', () => {
  it('applies defaults when only the required var is set', () => {
    expect(parseEnv(REQUIRED_ENV)).toEqual({
      config: {
        dailyCallCap: 600,
        dailyCallCapPerIp: 100,
        perIpPerMin: 60,
        trustProxyHops: 0,
      },
      port: 3000,
    })
  })

  it('coerces valid string values to numbers', () => {
    expect(
      parseEnv({
        ...REQUIRED_ENV,
        PORT: '8080',
        RATE_LIMIT_PER_IP_PER_MIN: '30',
        RAWG_DAILY_CALL_CAP: '100',
        RAWG_DAILY_CALL_CAP_PER_IP: '20',
        TRUST_PROXY_HOPS: '2',
      }),
    ).toEqual({
      config: {
        dailyCallCap: 100,
        dailyCallCapPerIp: 20,
        perIpPerMin: 30,
        trustProxyHops: 2,
      },
      port: 8080,
    })
  })

  it('accepts 0 trusted proxy hops', () => {
    expect(
      parseEnv({ ...REQUIRED_ENV, TRUST_PROXY_HOPS: '0' }).config
        .trustProxyHops,
    ).toBe(0)
  })

  it('ignores unrelated env vars', () => {
    expect(() =>
      parseEnv({ ...REQUIRED_ENV, NODE_ENV: 'production' }),
    ).not.toThrow()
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
    ['RAWG_DAILY_CALL_CAP_PER_IP', '0'],
    ['RAWG_DAILY_CALL_CAP_PER_IP', 'abc'],
    ['RAWG_DAILY_CALL_CAP_PER_IP', ''],
    ['TRUST_PROXY_HOPS', '-1'],
    ['TRUST_PROXY_HOPS', '1.5'],
    ['TRUST_PROXY_HOPS', ''],
    ['TRUST_PROXY_HOPS', '  '],
    ['RAWG_API_KEY', undefined],
    ['RAWG_API_KEY', ''],
    ['RAWG_API_KEY', '  '],
  ])('throws naming %s when it is %j', (name, value) => {
    expect(() => parseEnv({ ...REQUIRED_ENV, [name]: value })).toThrow(name)
  })

  it('reports every invalid var at once', () => {
    expect(() =>
      parseEnv({ ...REQUIRED_ENV, PORT: 'abc', RAWG_DAILY_CALL_CAP: '0' }),
    ).toThrow(/PORT[\s\S]*RAWG_DAILY_CALL_CAP/)
  })
})
