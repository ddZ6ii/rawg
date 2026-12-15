import type { Genre } from '@rawg/shared'

import { GenreList, GenreListSkeleton } from '@/features/genres'
import { SuspenseQueryBoundary, useProto, WidgetErrorFallback } from '@/shared'

import { GenreListErrorPrototype } from './genre-list.prototype'

export function GenresPanel({
  selectedGenre,
  onSelectGenre,
}: {
  selectedGenre: Genre | null
  onSelectGenre: (genre: Genre | null) => void
}) {
  const anyProto = useProto()
  // Static initialData covers fetch failures: only a render bug ("unknown") reaches this slot
  const proto =
    anyProto?.scenario === 'unknown' && !anyProto.offline ? anyProto : null
  if (proto)
    return (
      <>
        <h2 className="pl-2 text-lg font-semibold">Genres</h2>
        <GenreListErrorPrototype proto={proto} />
      </>
    )

  return (
    <>
      <h2 className="pl-2 text-lg font-semibold">Genres</h2>

      <SuspenseQueryBoundary
        fallback={(props) => (
          <WidgetErrorFallback
            message="Couldn't load genres."
            className="mt-1 pl-2 text-sm"
            {...props}
          />
        )}
        loadingFallback={<GenreListSkeleton />}
      >
        <GenreList
          selectedGenre={selectedGenre}
          onSelectGenre={onSelectGenre}
        />
      </SuspenseQueryBoundary>
    </>
  )
}
