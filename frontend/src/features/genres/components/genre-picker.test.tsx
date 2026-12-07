import { queryOptions } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Genre } from '@rawg/shared'

import { createGenresQueryOptions } from '@/features/genres/services'
import { createGenre, RenderWithProvider } from '@/tests/utilities'

import { GenrePicker } from './genre-picker'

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

function renderGenrePicker(selectedGenre: Genre | null = null) {
  const onSelectGenre = vi.fn()
  const view = render(
    <GenrePicker selectedGenre={selectedGenre} onSelectGenre={onSelectGenre} />,
    { wrapper: RenderWithProvider },
  )
  return { ...view, onSelectGenre }
}

describe('GenrePicker', () => {
  it('lists "All Genres" first, then a tile per genre', async () => {
    mockGenres([action, indie])
    renderGenrePicker()

    await screen.findByRole('button', { name: 'Action' })
    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['All Genres', 'Action', 'Indie'])
  })

  it('marks "All Genres" as pressed when nothing is selected', async () => {
    mockGenres([action])
    renderGenrePicker(null)

    expect(
      await screen.findByRole('button', { name: 'All Genres' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('marks the selected genre as pressed', async () => {
    mockGenres([action, indie])
    renderGenrePicker(indie)

    expect(
      await screen.findByRole('button', { name: 'Indie' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Action' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'All Genres' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('calls onSelectGenre with the clicked genre', async () => {
    const user = userEvent.setup()
    mockGenres([action, indie])
    const { onSelectGenre } = renderGenrePicker()

    await user.click(await screen.findByRole('button', { name: 'Indie' }))

    expect(onSelectGenre).toHaveBeenCalledWith(indie)
  })

  it('calls onSelectGenre with null for "All Genres"', async () => {
    const user = userEvent.setup()
    mockGenres([action, indie])
    const { onSelectGenre } = renderGenrePicker(indie)

    await user.click(await screen.findByRole('button', { name: 'All Genres' }))

    expect(onSelectGenre).toHaveBeenCalledWith(null)
  })

  it('shows a message when there are no genres', async () => {
    mockGenres([])
    renderGenrePicker()

    expect(await screen.findByText('No genres found.')).toBeInTheDocument()
  })
})
