import { queryOptions } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Genre } from '@rawg/shared'

import { createGenresQueryOptions } from '@/features/genres/services'
import { RenderWithProvider } from '@/tests/utilities'

import { GenresPanel } from './genres-panel'

vi.mock('@/features/genres/services', () => ({
  createGenresQueryOptions: vi.fn(),
}))

describe('GenresPanel', () => {
  // React logs caught render errors; silence them to keep test output clean
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(vi.fn())
  })

  // The real list is seeded with bundled data, so only a render bug reaches
  // the fallback. Without that seed, a failed fetch throws while rendering
  it('shows a one-line error when the list fails to render', async () => {
    vi.mocked(createGenresQueryOptions).mockReturnValue(
      queryOptions<Genre[]>({
        queryKey: ['genres', 'test'],
        queryFn: () => Promise.reject(new Error('boom')),
      }) as unknown as ReturnType<typeof createGenresQueryOptions>,
    )

    render(<GenresPanel selectedGenre={null} onSelectGenre={vi.fn()} />, {
      wrapper: RenderWithProvider,
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t load genres.',
    )
    expect(screen.getByRole('heading', { name: 'Genres' })).toBeInTheDocument()
  })
})
