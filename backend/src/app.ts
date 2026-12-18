import express from 'express'

import { errorHandler } from './middlewares/index.js'
import { gamesRouter, genresRouter, platformsRouter } from './routes/index.js'

export const createApp = (): ReturnType<typeof express> => {
  const app = express()

  app.use(gamesRouter)
  app.use(genresRouter)
  app.use(platformsRouter)
  app.use(errorHandler)

  return app
}
