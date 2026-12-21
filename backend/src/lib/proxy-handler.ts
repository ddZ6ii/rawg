import type { RequestHandler } from 'express'
import * as z from 'zod/mini'

import { InvalidInputError } from '@rawg/shared'

import { stripApiKey } from '../utilities/strip-api-key.js'
import { cache, toCacheKey } from './cache.js'
import { RAWG_API_ENDPOINTS, rawgClient } from './rawg-client.js'

type ProxyHandlerOptions = {
  paramsSchema: z.core.$ZodType<Record<string, unknown>>
  upstream: (typeof RAWG_API_ENDPOINTS)[keyof typeof RAWG_API_ENDPOINTS]
  resultSchema: z.core.$ZodType<{
    next: string | null
    previous: string | null
  }>
}

/**
 * Builds an Express handler that proxies a GET to a RAWG endpoint: validates
 * the query, serves it from the cache when present, otherwise fetches
 * `upstream`, parses the response, strips the API key from `next`/`previous`,
 * caches and returns it. Invalid queries throw `InvalidInputError` (400).
 */
export function createProxyHandler(
  options: ProxyHandlerOptions,
): RequestHandler {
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

    const { data } = await rawgClient.get<unknown>(options.upstream, {
      params,
    })
    const parsed = z.parse(options.resultSchema, data)

    parsed.next = stripApiKey(parsed.next)
    parsed.previous = stripApiKey(parsed.previous)

    cache.set(cacheKey, parsed)

    res.json(parsed)
  }
}
