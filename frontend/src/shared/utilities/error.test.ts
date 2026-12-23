import { describe, expect, it } from 'vitest'

import { createHttpError, createValidationError } from '@/tests/utilities'

import { getErrorKind, getErrorMessage, isRetryableError } from './error'

describe('getErrorKind', () => {
  it('returns network for HttpError with no status (offline, DNS, timeout)', () => {
    expect(getErrorKind(createHttpError(undefined))).toBe('network')
  })

  it('returns server for HttpError with 5xx status', () => {
    expect(getErrorKind(createHttpError(500))).toBe('server')
    expect(getErrorKind(createHttpError(503))).toBe('server')
    expect(getErrorKind(createHttpError(504))).toBe('server')
  })

  it('returns server for ValidationError', () => {
    expect(getErrorKind(createValidationError())).toBe('server')
  })

  it('returns client for HttpError with 4xx status', () => {
    expect(getErrorKind(createHttpError(400))).toBe('client')
    expect(getErrorKind(createHttpError(404))).toBe('client')
  })

  it('returns unknown for other errors', () => {
    expect(getErrorKind(new Error('oops'))).toBe('unknown')
    expect(getErrorKind('oops')).toBe('unknown')
    expect(getErrorKind(undefined)).toBe('unknown')
  })
})

describe('isRetryableError', () => {
  it('returns false for ValidationError', () => {
    expect(isRetryableError(createValidationError())).toBe(false)
  })

  it('returns true for HttpError with no status', () => {
    expect(isRetryableError(createHttpError(undefined))).toBe(true)
  })

  it('returns true for HttpError with 5xx status', () => {
    expect(isRetryableError(createHttpError(500))).toBe(true)
    expect(isRetryableError(createHttpError(503))).toBe(true)
    expect(isRetryableError(createHttpError(504))).toBe(true)
  })

  it('returns false for HttpError with 4xx status', () => {
    expect(isRetryableError(createHttpError(400))).toBe(false)
    expect(isRetryableError(createHttpError(404))).toBe(false)
  })

  it('returns false for unknown errors', () => {
    expect(isRetryableError(new Error('oops'))).toBe(false)
    expect(isRetryableError('oops')).toBe(false)
    expect(isRetryableError(undefined)).toBe(false)
  })
})

describe('getErrorMessage', () => {
  it('returns generic server message for ValidationError', () => {
    expect(getErrorMessage(createValidationError())).toBe(
      'Something went wrong on our end. Please try again later.',
    )
  })

  it('returns network message for HttpError with no status', () => {
    expect(getErrorMessage(createHttpError(undefined))).toBe(
      'Can’t reach the server. Check your connection.',
    )
  })

  it('returns not-found message for 404', () => {
    expect(getErrorMessage(createHttpError(404))).toBe(
      'We couldn’t find what you were looking for.',
    )
  })

  it('returns server-issues message for 5xx', () => {
    expect(getErrorMessage(createHttpError(500))).toBe(
      'The server is having issues. Please try again shortly.',
    )
    expect(getErrorMessage(createHttpError(504))).toBe(
      'The server is having issues. Please try again shortly.',
    )
  })

  it('returns generic request message for other statuses', () => {
    expect(getErrorMessage(createHttpError(400))).toBe(
      'Something went wrong with that request.',
    )
  })

  it('returns generic fallback for unknown errors', () => {
    expect(getErrorMessage(new Error('oops'))).toBe(
      'An unexpected error occurred.',
    )
    expect(getErrorMessage('oops')).toBe('An unexpected error occurred.')
  })
})
