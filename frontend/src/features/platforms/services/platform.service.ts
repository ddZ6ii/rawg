import { queryOptions } from '@tanstack/react-query'

import {
  InvalidInputError,
  type Platform,
  PlatformSchema,
  type PlatformsPaginatedResponse,
  type PlatformsParams,
  PlatformsParamsSchema,
} from '@rawg/shared'

import { API_ENDPOINTS, createHttpService, withStaticSnapshot } from '@/shared'

const PLATFORM_KEYS = {
  // Query keys
  all: ['platforms'] as const,
}

const platformService = createHttpService(API_ENDPOINTS.platforms)

export function createPlatformsQueryOptions<TData = Platform[]>({
  initialData,
  options = {},
  select,
}: {
  initialData?: PlatformsPaginatedResponse
  options?: PlatformsParams
  select?: (platforms: Platform[]) => TData
} = {}) {
  const parsedOptions = PlatformsParamsSchema.safeParse(options)
  if (!parsedOptions.success) {
    throw new InvalidInputError(
      parsedOptions.error,
      'Invalid query options passed to createPlatformsQueryOptions',
    )
  }

  const params = parsedOptions.data

  return queryOptions({
    queryKey:
      Object.keys(params).length > 0
        ? [...PLATFORM_KEYS.all, params]
        : PLATFORM_KEYS.all,
    queryFn: ({ signal }) =>
      platformService.getAll({ schema: PlatformSchema, signal, params }),
    select: (response) =>
      (select ? select(response.results) : response.results) as TData,
    ...withStaticSnapshot(initialData),
  })
}
