import { useSuspenseQuery } from '@tanstack/react-query'
import { Layers } from 'lucide-react'
import { MdOutlineWebAssetOff } from 'react-icons/md'

import type { Genre } from '@rawg/shared'

import { paginatedGenresByName } from '@/features/genres/data'
import { createGenresQueryOptions } from '@/features/genres/services'
import { ALL_GENRES_LABEL } from '@/features/genres/utilities'
import { getCroppedImage, PickerGrid, PickerTile } from '@/shared'

export function GenrePicker({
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
    <PickerGrid label="Genres">
      <li>
        <PickerTile
          label={ALL_GENRES_LABEL}
          Icon={Layers}
          isSelected={selectedGenre === null}
          onClick={() => {
            onSelectGenre(null)
          }}
        />
      </li>

      {genres.map((genre) => {
        const isSelected = selectedGenre?.id === genre.id
        const imageUrl = genre.image_background
          ? getCroppedImage(genre.image_background)
          : undefined
        return (
          <li key={genre.id}>
            <PickerTile
              label={genre.name}
              imageUrl={imageUrl}
              Icon={MdOutlineWebAssetOff}
              isSelected={isSelected}
              onClick={() => {
                onSelectGenre(genre)
              }}
            />
          </li>
        )
      })}
    </PickerGrid>
  )
}
