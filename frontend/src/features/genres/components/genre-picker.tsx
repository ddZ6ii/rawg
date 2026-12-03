import { useSuspenseQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { MdOutlineWebAssetOff } from 'react-icons/md'

import type { Genre } from '@rawg/shared'

import { paginatedGenresByName } from '@/features/genres/data'
import { createGenresQueryOptions } from '@/features/genres/services'
import { cn, getCroppedImage } from '@/shared'

/**
 * Grid of image tiles to pick a genre, for touch screens. Choosing the
 * selected genre again is passed through so the caller can toggle it off.
 */
function GenrePicker({
  selectedGenre,
  onSelectGenre,
}: {
  selectedGenre: Genre | null
  onSelectGenre: (genre: Genre) => void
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
    <ul aria-label="Genres" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {genres.map((genre) => {
        const isSelected = selectedGenre?.id === genre.id
        return (
          <li key={genre.id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                onSelectGenre(genre)
              }}
              className={cn(
                'bg-muted focus-visible:ring-ring/50 relative block h-20 w-full overflow-hidden rounded-lg text-left ring-2 ring-transparent outline-none focus-visible:ring-[3px]',
                isSelected && 'ring-primary',
              )}
            >
              {genre.image_background ? (
                <img
                  src={getCroppedImage(genre.image_background)}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                <MdOutlineWebAssetOff className="text-muted-foreground absolute top-2 left-2 size-5" />
              )}
              <span className="absolute inset-0 bg-linear-to-t from-black/80 to-black/10" />
              <span className="absolute bottom-2 left-2 text-sm font-semibold text-white">
                {genre.name}
              </span>
              {isSelected && (
                <Check
                  aria-hidden
                  className="bg-primary text-primary-foreground absolute top-2 right-2 size-5 rounded-full p-0.5"
                />
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export { GenrePicker }
