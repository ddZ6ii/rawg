import express from 'express'

import { type AppConfig, DEFAULT_APP_CONFIG } from './config.js'
import { createDailyQuota } from './lib/daily-quota.js'
import { createRateLimiter, errorHandler } from './middlewares/index.js'
import {
  createGamesRouter,
  createGenresRouter,
  createPlatformsRouter,
} from './routes/index.js'

type AppOptions = Partial<AppConfig> & { now?: () => number }

export const createApp = (
  options: AppOptions = {},
): ReturnType<typeof express> => {
  const app = express()

  const config = { ...DEFAULT_APP_CONFIG, ...options }

  const limiter = createRateLimiter({ limit: config.perIpPerMin })
  const quota = createDailyQuota({
    limit: config.dailyCallCap,
    limitPerClient: config.dailyCallCapPerIp,
    now: config.now,
  })
  const deps = { quota }

  app.set('trust proxy', config.trustProxyHops)
  app.use(limiter)

  app.use(createGamesRouter(deps))
  app.use(createGenresRouter(deps))
  app.use(createPlatformsRouter(deps))
  app.use(errorHandler)

  return app
}
