// PROTOTYPE (throwaway): genre list for the mobile variants.
import { useSuspenseQuery } from '@tanstack/react-query'

import { paginatedGenresByName } from '@/features/genres/data'
import { createGenresQueryOptions } from '@/features/genres/services'

export function useGenres() {
  return useSuspenseQuery(
    createGenresQueryOptions({
      initialData: paginatedGenresByName,
      options: { ordering: 'name' },
    }),
  ).data
}
