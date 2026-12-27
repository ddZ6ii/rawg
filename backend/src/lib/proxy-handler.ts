import type { RequestHandler } from 'express'
import { ipKeyGenerator } from 'express-rate-limit'
import * as z from 'zod/mini'

import { InvalidInputError } from '@rawg/shared'

import { QuotaExceededError } from '../errors/quota-exceeded.error.js'
import { stripApiKey } from '../utilities/strip-api-key.js'
import { cache, toCacheKey } from './cache.js'
import type { DailyQuota } from './daily-quota.js'
import {
  RAWG_API_ENDPOINTS,
  RAWG_TIMEOUT_MS,
  rawgClient,
} from './rawg-client.js'

/** App-level dependencies every proxy handler shares (one instance per app). */
type ProxyDeps = {
  quota: DailyQuota
}

type ProxyHandlerOptions = ProxyDeps & {
  paramsSchema: z.core.$ZodType<Record<string, unknown>>
  upstream: (typeof RAWG_API_ENDPOINTS)[keyof typeof RAWG_API_ENDPOINTS]
  resultSchema: z.core.$ZodType<{
    next: string | null
    previous: string | null
  }>
}

/**
 * Builds an Express handler that proxies a GET to a RAWG endpoint: validates
 * the query, serves it from the cache when present, otherwise reserves a call
 * from `quota` for the client's IP, fetches `upstream`, parses the response,
 * strips the API key from `next`/`previous`, caches and returns it. Invalid
 * queries throw `InvalidInputError` (400); a spent quota throws
 * `QuotaExceededError` (429 for the client's limit, 503 for the app's). Pass
 * the app's single `quota` to every handler, so all routes share its limits.
 */
function createProxyHandler(options: ProxyHandlerOptions): RequestHandler {
  return async (req, res) => {
    const parsedQuery = z.safeParse(options.paramsSchema, req.query)

    if (!parsedQuery.success) {
      throw new InvalidInputError(parsedQuery.error, 'Invalid query parameters')
    }

    const params = parsedQuery.data

    const cacheKey = toCacheKey(options.upstream, params)
    const cached = cache.get(cacheKey)
    if (cached) {
      res.json(cached)
      return
    }

    // Same key as the per-minute limiter: IPv6 clients are grouped by subnet.
    // `req.ip` is only undefined once the client has disconnected.
    const result = options.quota.tryConsume(ipKeyGenerator(req.ip ?? ''))
    if (!result.ok) {
      throw new QuotaExceededError(result.scope, result.retryAfterSec)
    }

    const { data } = await rawgClient.get<unknown>(options.upstream, {
      params,
      signal: AbortSignal.timeout(RAWG_TIMEOUT_MS),
    })
    const parsed = z.parse(options.resultSchema, data)

    parsed.next = stripApiKey(parsed.next)
    parsed.previous = stripApiKey(parsed.previous)

    cache.set(cacheKey, parsed)

    res.json(parsed)
  }
}

export { createProxyHandler, type ProxyDeps }
