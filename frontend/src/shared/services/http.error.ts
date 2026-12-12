import type { AxiosError } from 'axios'

export class HttpError extends Error {
  status?: number

  constructor(error: AxiosError) {
    super(error.message)
    this.name = 'HttpError'
    this.status = error.response?.status
    this.cause = error
  }
}
