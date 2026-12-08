import { queryOptions } from '@tanstack/react-query'

import {
  GenreSchema,
  GenresParamsSchema,
  InvalidInputError,
  type Genre,
  type GenresPaginatedResponse,
  type GenresParams,
} from '@rawg/shared'

import { API_ENDPOINTS, createHttpService } from '@/shared'

const GENRE_KEYS = {
  // Query keys
  all: ['genres'] as const,
}

const genreService = createHttpService(API_ENDPOINTS.genres)

function createGenresQueryOptions<TData = Genre[]>({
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
    queryFn: ({ signal }) => genreService.getAll(GenreSchema, signal, params),
    select: (response) =>
      (select ? select(response.results) : response.results) as TData,
    ...(initialData && {
      initialData,
      initialDataUpdatedAt: 0, // treat the snapshot as stale immediately
      staleTime: 1000 * 60 * 60 * 24, // override global Infinity: refetch once, then fresh 24h
    }),
  })
}

export { createGenresQueryOptions }
