import type { FallbackProps } from 'react-error-boundary'

import type { Genre } from '@rawg/shared'

import { GenreList, GenreListSkeleton } from '@/features/genres'
import { InlineError, SuspenseQueryBoundary } from '@/shared'

function GenresPanelErrorFallback({
  error,
  resetErrorBoundary,
}: FallbackProps) {
  return (
    <InlineError
      error={error}
      resource="genres"
      onRetry={resetErrorBoundary}
      retryStyle="link"
      className="mt-2"
    />
  )
}

export function GenresPanel({
  selectedGenre,
  onSelectGenre,
}: {
  selectedGenre: Genre | null
  onSelectGenre: (genre: Genre | null) => void
}) {
  return (
    <>
      <h2 className="pl-2 text-lg font-semibold">Genres</h2>

      <SuspenseQueryBoundary
        FallbackComponent={GenresPanelErrorFallback}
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
