import axios from 'axios'
import type { NextFunction, Request, Response } from 'express'
import * as z from 'zod/mini'

import { InvalidInputError } from '@rawg/shared'

import { QuotaExceededError } from '../errors/quota-exceeded.error.js'

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof InvalidInputError) {
    res.status(400).json({ error: error.message })
    return
  }

  if (error instanceof QuotaExceededError) {
    res.set('Retry-After', String(error.retryAfterSec))
    if (error.scope === 'client') {
      res
        .status(429)
        .json({ error: 'Daily limit reached for this client, try again later' })
      return
    }
    res
      .status(503)
      .json({ error: 'Daily upstream request limit reached, try again later' })
    return
  }

  // The only signal on a RAWG call is its deadline, so a cancel is a timeout
  if (axios.isCancel(error)) {
    res.status(504).json({ error: 'Upstream RAWG API request timed out' })
    return
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 502
    res.status(status).json({ error: 'Upstream RAWG API request failed' })
    return
  }

  if (error instanceof z.core.$ZodError) {
    res
      .status(502)
      .json({ error: 'Upstream RAWG API response failed validation' })
    return
  }

  console.error(error)
  res.status(500).json({ error: 'Internal server error' })
}
