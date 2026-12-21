import { Router, type Router as RouterType } from 'express'

import {
  GameSchema,
  GamesParamsSchema,
  PaginatedResponseSchema,
} from '@rawg/shared'

import { createProxyHandler } from '../lib/proxy-handler.js'
import { RAWG_API_ENDPOINTS } from '../lib/rawg-client.js'

export const gamesRouter: RouterType = Router().get(
  '/games',
  createProxyHandler({
    paramsSchema: GamesParamsSchema,
    resultSchema: PaginatedResponseSchema(GameSchema),
    upstream: RAWG_API_ENDPOINTS.games,
  }),
)
