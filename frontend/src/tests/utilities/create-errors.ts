import { AxiosError, type AxiosResponse } from 'axios'
import * as z from 'zod/mini'

import { HttpError, ValidationError } from '@/shared/services'

type HttpErrorOptions = {
  retryAfter?: string
}

/** An `HttpError` with `status` (and a `Retry-After` header when `retryAfter` is given), or with no response (network) when `status` is omitted. */
function createHttpError(
  status?: number,
  options: HttpErrorOptions = {},
): HttpError {
  const headers =
    options.retryAfter === undefined
      ? {}
      : { 'retry-after': options.retryAfter }

  const response =
    status === undefined
      ? undefined
      : ({
          headers,
          status,
        } as AxiosResponse)

  return new HttpError(
    new AxiosError('Request failed', undefined, undefined, undefined, response),
  )
}

/** A `ValidationError` from a real failed parse. */
function createValidationError(): ValidationError {
  const result = z.safeParse(z.object({ id: z.number() }), {})
  if (result.success) throw new Error('Expected validation to fail')

  return new ValidationError(result.error)
}

export { createHttpError, createValidationError }
