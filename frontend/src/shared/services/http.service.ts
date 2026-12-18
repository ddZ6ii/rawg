import axios from 'axios'
import * as z from 'zod/mini'

import { PaginatedResponseSchema } from '@rawg/shared'

import { apiClient } from './api-client.service'
import { HttpError } from './http.error'
import { ValidationError } from './validation.error'

type Options<TSchema> = {
  pageParam?: number
  params?: Record<string, unknown>
  schema: TSchema
  signal?: AbortSignal
}

class HttpService {
  endpoint: string
  constructor(endpoint: string) {
    this.endpoint = endpoint
  }

  async getAll<TSchema extends z.core.SomeType>({
    pageParam,
    params,
    schema,
    signal,
  }: Options<TSchema>) {
    try {
      const response = await apiClient.get(this.endpoint, {
        signal,
        params: { ...params, page: pageParam },
      })
      return z.parse(PaginatedResponseSchema(schema), response.data)
    } catch (error) {
      if (axios.isCancel(error)) throw error
      if (error instanceof z.core.$ZodError) throw new ValidationError(error)
      if (axios.isAxiosError(error)) throw new HttpError(error)
      throw error
    }
  }
}

export const createHttpService = (endpoint: string) => new HttpService(endpoint)
