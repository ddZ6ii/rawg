import { Router, type Router as RouterType } from 'express'

import {
  PaginatedResponseSchema,
  PlatformSchema,
  PlatformsParamsSchema,
} from '@rawg/shared'

import { createProxyHandler, type ProxyDeps } from '../lib/proxy-handler.js'
import { RAWG_API_ENDPOINTS } from '../lib/rawg-client.js'

export const createPlatformsRouter = (deps: ProxyDeps): RouterType =>
  Router().get(
    '/platforms',
    createProxyHandler({
      ...deps,
      paramsSchema: PlatformsParamsSchema,
      resultSchema: PaginatedResponseSchema(PlatformSchema),
      upstream: RAWG_API_ENDPOINTS.platforms,
    }),
  )
