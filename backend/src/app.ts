import express from 'express'

import type { AppConfig } from './config.js'
import { errorHandler } from './middlewares/index.js'
import { gamesRouter, genresRouter, platformsRouter } from './routes/index.js'

type AppOptions = Partial<AppConfig> & { now?: () => number }

export const createApp = (
  _config: AppOptions = {},
): ReturnType<typeof express> => {
  const app = express()

  app.use(gamesRouter)
  app.use(genresRouter)
  app.use(platformsRouter)
  app.use(errorHandler)

  return app
}
