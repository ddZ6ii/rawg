import { Router, type Router as RouterType } from 'express'
import * as z from 'zod/mini'

import {
  GameSchema,
  type GamesPaginatedResponse,
  GamesParamsSchema,
  InvalidInputError,
  PaginatedResponseSchema,
} from '@rawg/shared'

import { cache } from '../lib/cache.js'
import { RAWG_API_ENDPOINTS, rawgClient } from '../lib/rawg-client.js'
import { stripApiKey } from '../utilities/strip-api-key.js'

export const gamesRouter: RouterType = Router().get(
  '/games',
  async (req, res) => {
    const cacheKey = req.originalUrl
    const cached = cache.get(cacheKey)
    if (cached) {
      res.json(cached)
      return
    }

    const parsedQuery = z.safeParse(GamesParamsSchema, req.query)
    if (!parsedQuery.success) {
      throw new InvalidInputError(parsedQuery.error, 'Invalid query parameters')
    }

    const { data } = await rawgClient.get<GamesPaginatedResponse>(
      RAWG_API_ENDPOINTS.games,
      {
        params: parsedQuery.data,
      },
    )
    const parsed = z.parse(PaginatedResponseSchema(GameSchema), data)

    parsed.next = stripApiKey(parsed.next)
    parsed.previous = stripApiKey(parsed.previous)

    cache.set(cacheKey, parsed)

    res.json(parsed)
  },
)
