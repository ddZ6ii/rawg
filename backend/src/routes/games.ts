import { Router, type Router as RouterType } from 'express'

import {
  GameSchema,
  GamesParamsSchema,
  PaginatedResponseSchema,
} from '@rawg/shared'

import { createProxyHandler, type ProxyDeps } from '../lib/proxy-handler.js'
import { RAWG_API_ENDPOINTS } from '../lib/rawg-client.js'

export const createGamesRouter = (deps: ProxyDeps): RouterType =>
  Router().get(
    '/games',
    createProxyHandler({
      ...deps,
      paramsSchema: GamesParamsSchema,
      resultSchema: PaginatedResponseSchema(GameSchema),
      upstream: RAWG_API_ENDPOINTS.games,
    }),
  )
