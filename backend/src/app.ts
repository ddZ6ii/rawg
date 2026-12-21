import express from 'express'

import { type AppConfig, DEFAULT_APP_CONFIG } from './config.js'
import { createRateLimiter, errorHandler } from './middlewares/index.js'
import { gamesRouter, genresRouter, platformsRouter } from './routes/index.js'

type AppOptions = Partial<AppConfig> & { now?: () => number }

export const createApp = (
  options: AppOptions = {},
): ReturnType<typeof express> => {
  const app = express()

  const config = { ...DEFAULT_APP_CONFIG, ...options }

  const limiter = createRateLimiter({ limit: config.perIpPerMin })

  app.set('trust proxy', config.trustProxyHops)
  app.use(limiter)

  app.use(gamesRouter)
  app.use(genresRouter)
  app.use(platformsRouter)
  app.use(errorHandler)

  return app
}
