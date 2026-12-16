import { queryOptions } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Genre } from '@rawg/shared'

import { paginatedGenresByName } from '@/features/genres/data'
import { createGenresQueryOptions } from '@/features/genres/services'
import { ALL_GENRES_LABEL } from '@/features/genres/utilities'
import { createGenre, RenderWithProvider } from '@/tests/utilities'

import { GenreList, GenreListSkeleton } from './genre-list'

vi.mock('@/features/genres/services', () => ({
  createGenresQueryOptions: vi.fn(),
}))

const action = createGenre({ id: 1, name: 'Action' })
const indie = createGenre({ id: 2, name: 'Indie' })

function mockGenres(genres: Genre[]) {
  vi.mocked(createGenresQueryOptions).mockReturnValue(
    queryOptions({
      queryKey: ['genres', 'test'],
      queryFn: () => Promise.resolve(genres),
    }) as unknown as ReturnType<typeof createGenresQueryOptions>,
  )
}

function renderGenreList(selectedGenre: Genre | null = null) {
  const onSelectGenre = vi.fn()
  const view = render(
    <GenreList selectedGenre={selectedGenre} onSelectGenre={onSelectGenre} />,
    { wrapper: RenderWithProvider },
  )
  return { ...view, onSelectGenre }
}

describe('GenreList', () => {
  it('renders "All Genres" first, then a list item for each genre', async () => {
    mockGenres([action, indie])
    renderGenreList()

    await screen.findByRole('button', { name: 'Action' })
    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual([ALL_GENRES_LABEL, 'Action', 'Indie'])
  })

  it('shows "No genres found." when there are none', async () => {
    mockGenres([])
    renderGenreList()

    expect(await screen.findByText('No genres found.')).toBeInTheDocument()
  })

  it('presses only "All Genres" when no genre is selected', async () => {
    mockGenres([action, indie])
    renderGenreList()

    await screen.findByRole('button', { name: 'Action' })
    expect(screen.getAllByRole('button', { pressed: true })).toEqual([
      screen.getByRole('button', { name: ALL_GENRES_LABEL }),
    ])
  })

  it('presses only the selected genre', async () => {
    mockGenres([action, indie])
    renderGenreList(indie)

    await screen.findByRole('button', { name: 'Indie' })
    expect(screen.getAllByRole('button', { pressed: true })).toEqual([
      screen.getByRole('button', { name: 'Indie' }),
    ])
  })

  it('calls onSelectGenre with the clicked genre', async () => {
    mockGenres([action, indie])
    const user = userEvent.setup()
    const { onSelectGenre } = renderGenreList()

    await user.click(await screen.findByRole('button', { name: 'Indie' }))

    expect(onSelectGenre).toHaveBeenCalledExactlyOnceWith(indie)
  })

  it('calls onSelectGenre with null when "All Genres" is clicked', async () => {
    mockGenres([action, indie])
    const user = userEvent.setup()
    const { onSelectGenre } = renderGenreList(indie)

    await user.click(
      await screen.findByRole('button', { name: ALL_GENRES_LABEL }),
    )

    expect(onSelectGenre).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('reports the selected genre again when it is clicked, and keeps it pressed', async () => {
    mockGenres([action, indie])
    const user = userEvent.setup()
    const { onSelectGenre } = renderGenreList(indie)

    const indieButton = await screen.findByRole('button', { name: 'Indie' })
    await user.click(indieButton)

    expect(onSelectGenre).toHaveBeenCalledExactlyOnceWith(indie)
    expect(indieButton).toHaveAttribute('aria-pressed', 'true')
  })

  it('seeds the name-ordered query with the static snapshot', async () => {
    mockGenres([action])
    renderGenreList()

    await screen.findByRole('button', { name: 'Action' })

    expect(createGenresQueryOptions).toHaveBeenCalledWith({
      initialData: paginatedGenresByName,
      options: { ordering: 'name' },
    })
  })
})

describe('GenreListSkeleton', () => {
  it('renders one skeleton item per genre plus "All Genres" by default', () => {
    render(<GenreListSkeleton />)

    expect(document.querySelectorAll('li')).toHaveLength(
      paginatedGenresByName.count + 1,
    )
  })

  it('renders a custom number of skeleton items', () => {
    render(<GenreListSkeleton length={3} />)

    expect(document.querySelectorAll('li')).toHaveLength(3)
  })
})
