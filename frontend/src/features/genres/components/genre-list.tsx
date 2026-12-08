import { useSuspenseQuery } from '@tanstack/react-query'
import { Layers } from 'lucide-react'
import { memo } from 'react'

import type { Genre } from '@rawg/shared'

import { paginatedGenresByName } from '@/features/genres/data'
import { createGenresQueryOptions } from '@/features/genres/services'
import { ALL_GENRES_LABEL } from '@/features/genres/utilities'

import { GenreItem, GenreItemSkeleton } from './genre-item'

function GenreListContainer({ children }: React.PropsWithChildren) {
  return <ul className="sticky top-4 space-y-4 rounded-md p-2">{children}</ul>
}

const GenreList = memo(function GenreList({
  selectedGenre,
  onSelectGenre,
}: {
  selectedGenre: Genre | null
  onSelectGenre: (nextGenre: Genre | null) => void
}) {
  const { data: genres } = useSuspenseQuery(
    createGenresQueryOptions({
      initialData: paginatedGenresByName,
      options: { ordering: 'name' },
    }),
  )

  if (genres.length === 0) {
    return <p className="text-muted-foreground">No genres found.</p>
  }

  return (
    <GenreListContainer>
      <GenreItem
        label={ALL_GENRES_LABEL}
        Icon={Layers}
        isSelected={selectedGenre === null}
        onClick={() => {
          onSelectGenre(null)
        }}
      />

      {genres.map((genre) => (
        <GenreItem
          key={genre.id}
          label={genre.name}
          imageUrl={genre.image_background ?? undefined}
          isSelected={selectedGenre?.id === genre.id}
          onClick={() => {
            onSelectGenre(genre)
          }}
        />
      ))}
    </GenreListContainer>
  )
})

// One row per genre, plus the leading "All Genres" item
const DEFAULT_SKELETON_LENGTH = paginatedGenresByName.count + 1

function GenreListSkeleton({
  length = DEFAULT_SKELETON_LENGTH,
}: {
  length?: number
}) {
  return (
    <GenreListContainer>
      {Array.from({ length }).map((_, index) => (
        // eslint-disable-next-line react-x/no-array-index-key -- static-length skeleton placeholders, never reordered/added/removed individually
        <GenreItemSkeleton key={index} />
      ))}
    </GenreListContainer>
  )
}

export { GenreList, GenreListSkeleton }
