import { AxiosError, type AxiosResponse } from 'axios'
import * as z from 'zod/mini'

import { HttpError, ValidationError } from '@/shared/services'

/** An `HttpError` with `status`, or with no response (network) when omitted. */
function createHttpError(status?: number): HttpError {
  const response =
    status === undefined ? undefined : ({ status } as AxiosResponse)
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
