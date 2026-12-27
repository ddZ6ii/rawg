import { Router, type Router as RouterType } from 'express'

import {
  GenreSchema,
  GenresParamsSchema,
  PaginatedResponseSchema,
} from '@rawg/shared'

import { createProxyHandler, type ProxyDeps } from '../lib/proxy-handler.js'
import { RAWG_API_ENDPOINTS } from '../lib/rawg-client.js'

export const createGenresRouter = (deps: ProxyDeps): RouterType =>
  Router().get(
    '/genres',
    createProxyHandler({
      ...deps,
      paramsSchema: GenresParamsSchema,
      resultSchema: PaginatedResponseSchema(GenreSchema),
      upstream: RAWG_API_ENDPOINTS.genres,
    }),
  )
