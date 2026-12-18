import { queryOptions } from '@tanstack/react-query'

import {
  type Genre,
  GenreSchema,
  type GenresPaginatedResponse,
  type GenresParams,
  GenresParamsSchema,
  InvalidInputError,
} from '@rawg/shared'

import { API_ENDPOINTS, createHttpService, withStaticSnapshot } from '@/shared'

const GENRE_KEYS = {
  // Query keys
  all: ['genres'] as const,
}

const genreService = createHttpService(API_ENDPOINTS.genres)

export function createGenresQueryOptions<TData = Genre[]>({
  initialData,
  options = {},
  select,
}: {
  initialData?: GenresPaginatedResponse
  options?: GenresParams
  select?: (genres: Genre[]) => TData
} = {}) {
  const parsedOptions = GenresParamsSchema.safeParse(options)
  if (!parsedOptions.success) {
    throw new InvalidInputError(
      parsedOptions.error,
      'Invalid query options passed to createGenresQueryOptions',
    )
  }

  const params = parsedOptions.data

  return queryOptions({
    queryKey:
      Object.keys(params).length > 0
        ? [...GENRE_KEYS.all, params]
        : GENRE_KEYS.all,
    queryFn: ({ signal }) =>
      genreService.getAll({ schema: GenreSchema, signal, params }),
    select: (response) =>
      (select ? select(response.results) : response.results) as TData,
    ...withStaticSnapshot(initialData),
  })
}
