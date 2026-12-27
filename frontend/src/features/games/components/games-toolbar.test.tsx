import { queryOptions } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Genre, Platform } from '@rawg/shared'

import type { GameQuery, GameQueryActions } from '@/features/games/types'
import { EMPTY_GAME_QUERY } from '@/features/games/utilities'
import { createGenresQueryOptions } from '@/features/genres'
import { createPlatformsQueryOptions } from '@/features/platforms'
import {
  createGenre,
  createPlatform,
  RenderWithProvider,
  setViewportWidth,
  silenceConsoleErrors,
} from '@/tests/utilities'

import { GamesToolbar } from './games-toolbar'

vi.mock('@/features/genres/services', () => ({
  createGenresQueryOptions: vi.fn(),
}))
vi.mock('@/features/platforms/services', () => ({
  createPlatformsQueryOptions: vi.fn(),
}))

const action = createGenre({ id: 4, name: 'Action' })
const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })

function renderToolbar(gameQuery: Partial<GameQuery> = {}) {
  const actions = {
    selectGenre: vi.fn(),
    selectPlatform: vi.fn(),
    selectSortOrder: vi.fn(),
    setSearch: vi.fn(),
    clearSearch: vi.fn(),
    clearFilters: vi.fn(),
    clearFiltersAndSearch: vi.fn(),
  } satisfies GameQueryActions
  render(
    <GamesToolbar
      gameQuery={{ ...EMPTY_GAME_QUERY, ...gameQuery }}
      isPending={false}
      traversalKey={0}
      actions={actions}
    />,
    { wrapper: RenderWithProvider },
  )
  return actions
}

/** Platforms and genres whose list throws while rendering (no bundled seed). */
function mockFailingLists() {
  silenceConsoleErrors()
  vi.mocked(createGenresQueryOptions).mockReturnValue(
    queryOptions<Genre[]>({
      queryKey: ['genres', 'failing'],
      queryFn: () => Promise.reject(new Error('boom')),
    }) as unknown as ReturnType<typeof createGenresQueryOptions>,
  )
  vi.mocked(createPlatformsQueryOptions).mockReturnValue(
    queryOptions<Platform[]>({
      queryKey: ['platforms', 'failing'],
      queryFn: () => Promise.reject(new Error('boom')),
    }) as unknown as ReturnType<typeof createPlatformsQueryOptions>,
  )
}

const sortByButton = () => screen.getByRole('button', { name: /^sort by/i })
const filtersButton = () => screen.getByRole('button', { name: /^filters/i })
const searchbox = () => screen.getByRole('searchbox', { name: 'Search' })

function expectLabels(visible: boolean) {
  expect(sortByButton()).toHaveAttribute('data-show-label', String(visible))
  expect(filtersButton()).toHaveAttribute('data-show-label', String(visible))
}

// The desktop layout is covered by the route tests. These run below the
// 1024px breakpoint, where the toolbar shows the mobile controls
describe('GamesToolbar', () => {
  beforeEach(() => {
    setViewportWidth(390)
    vi.mocked(createGenresQueryOptions).mockReturnValue(
      queryOptions({
        queryKey: ['genres', 'test'],
        queryFn: () => Promise.resolve([action] as Genre[]),
        initialData: [action] as Genre[],
      }) as unknown as ReturnType<typeof createGenresQueryOptions>,
    )
    vi.mocked(createPlatformsQueryOptions).mockReturnValue(
      queryOptions({
        queryKey: ['platforms', 'test'],
        queryFn: () => Promise.resolve([pc] as Platform[]),
        initialData: [pc] as Platform[],
      }) as unknown as ReturnType<typeof createPlatformsQueryOptions>,
    )
  })

  afterEach(() => {
    setViewportWidth(1024)
  })

  describe('button labels', () => {
    it('on phones, collapse while the search field has focus', () => {
      renderToolbar()

      expectLabels(true)

      act(() => {
        searchbox().focus()
      })
      expectLabels(false)

      act(() => {
        searchbox().blur()
      })
      expectLabels(true)
    })

    it('stay collapsed while focus moves to the clear button', async () => {
      const user = userEvent.setup()
      renderToolbar()

      await user.type(searchbox(), 'zelda')
      await user.tab()

      expect(screen.getByRole('button', { name: 'Clear search' })).toHaveFocus()
      expectLabels(false)
    })

    it('on tablets, stay visible while searching', () => {
      setViewportWidth(800)
      renderToolbar()

      act(() => {
        searchbox().focus()
      })

      expectLabels(true)
    })

    it('below 360px, are always hidden', () => {
      setViewportWidth(320)
      renderToolbar()

      expectLabels(false)
    })
  })

  describe('tooltips', () => {
    it('stay hidden when focus moves from a button to the search field', async () => {
      renderToolbar()

      for (const button of [sortByButton, filtersButton]) {
        act(() => {
          button().focus()
        })
        act(() => {
          searchbox().focus()
        })
      }

      expectLabels(false)
      await new Promise((resolve) => setTimeout(resolve, 400))
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    it('stay hidden when focus returns after closing the filters by touch', async () => {
      setViewportWidth(320)
      const user = userEvent.setup()
      renderToolbar()

      await user.pointer({ keys: '[TouchA]', target: filtersButton() })
      await user.pointer({
        keys: '[TouchA]',
        target: await screen.findByRole('button', { name: 'Done' }),
      })

      await waitFor(() => {
        expect(filtersButton()).toHaveFocus()
      })
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    it('show when focus returns after closing the filters with the keyboard', async () => {
      setViewportWidth(320)
      const user = userEvent.setup()
      renderToolbar()

      await user.pointer({ keys: '[TouchA]', target: filtersButton() })
      await screen.findByRole('dialog', { name: 'Filter By' })
      await user.keyboard('{Escape}')

      await waitFor(() => {
        expect(filtersButton()).toHaveFocus()
      })
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Filters')
    })
  })

  describe('filters', () => {
    it('move focus into each drawer as it opens and back as it closes', async () => {
      const user = userEvent.setup()
      renderToolbar()

      filtersButton().focus()
      await user.keyboard('{Enter}')
      const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
      await waitFor(() => {
        expect(
          within(drawer).getByRole('button', { name: /^platform/i }),
        ).toHaveFocus()
      })

      await user.keyboard('{Enter}')
      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'All Platforms' }),
        ).toHaveFocus()
      })
      await user.keyboard('{Escape}')
      await waitFor(() => {
        expect(
          within(drawer).getByRole('button', { name: /^platform/i }),
        ).toHaveFocus()
      })
    })

    it('name the button with the active filter count', () => {
      renderToolbar({ genre: action, platform: pc, search: 'zelda' })

      expect(filtersButton()).toHaveAccessibleName('Filters, 2 active')
    })

    it('name the button plainly when no filter is active', () => {
      renderToolbar({ search: 'zelda', sortOrder: 'name' })

      expect(filtersButton()).toHaveAccessibleName('Filters')
    })

    it('show current values in the "Filter By" drawer', async () => {
      const user = userEvent.setup()
      renderToolbar({ platform: pc })

      await user.click(filtersButton())
      const drawer = await screen.findByRole('dialog', { name: 'Filter By' })

      expect(
        within(drawer).getByRole('button', { name: /^platform/i }),
      ).toHaveTextContent('PC')
      expect(
        within(drawer).getByRole('button', { name: /^genre/i }),
      ).toHaveTextContent('All Genres')
    })

    it('clear only via an enabled "Clear filters" button', async () => {
      const user = userEvent.setup()
      const { clearFilters } = renderToolbar({ genre: action })

      await user.click(filtersButton())
      await user.click(
        await screen.findByRole('button', { name: 'Clear filters' }),
      )

      expect(clearFilters).toHaveBeenCalledOnce()
    })

    it('disable "Clear filters" when no filter is active', async () => {
      const user = userEvent.setup()
      renderToolbar({ search: 'zelda' })

      await user.click(filtersButton())

      expect(
        await screen.findByRole('button', { name: 'Clear filters' }),
      ).toBeDisabled()
    })

    it('return to "Filter By" after picking a platform', async () => {
      const user = userEvent.setup()
      const { selectPlatform } = renderToolbar()

      await user.click(filtersButton())
      await user.click(await screen.findByRole('button', { name: /platform/i }))
      await user.click(await screen.findByRole('button', { name: 'PC' }))

      expect(selectPlatform).toHaveBeenCalledWith(pc)
      await waitFor(() => {
        expect(
          screen.queryByRole('dialog', { name: 'Platform' }),
        ).not.toBeInTheDocument()
      })
      expect(
        screen.getByRole('dialog', { name: 'Filter By' }),
      ).toBeInTheDocument()
    })

    it('return to "Filter By" after picking a genre', async () => {
      const user = userEvent.setup()
      const { selectGenre } = renderToolbar()

      await user.click(filtersButton())
      await user.click(await screen.findByRole('button', { name: /^genre/i }))
      await user.click(await screen.findByRole('button', { name: 'Action' }))

      expect(selectGenre).toHaveBeenCalledWith(action)
      await waitFor(() => {
        expect(
          screen.queryByRole('dialog', { name: 'Genre' }),
        ).not.toBeInTheDocument()
      })
      expect(
        screen.getByRole('dialog', { name: 'Filter By' }),
      ).toBeInTheDocument()
    })

    // Re-picking is a plain "set": useGameQuery keeps the same query
    it('reports the genre again when its selected tile is picked again', async () => {
      const user = userEvent.setup()
      const { selectGenre } = renderToolbar({ genre: action })

      await user.click(filtersButton())
      await user.click(await screen.findByRole('button', { name: /^genre/i }))
      await user.click(await screen.findByRole('button', { name: 'Action' }))

      expect(selectGenre).toHaveBeenCalledExactlyOnceWith(action)
      await waitFor(() => {
        expect(
          screen.queryByRole('dialog', { name: 'Genre' }),
        ).not.toBeInTheDocument()
      })
    })
  })

  // Platforms and genres are seeded with bundled data, so only a render bug
  // reaches these fallbacks
  describe('list errors', () => {
    it('show a one-liner in the platform picker drawer', async () => {
      mockFailingLists()
      const user = userEvent.setup()
      renderToolbar()

      await user.click(filtersButton())
      await user.click(
        await screen.findByRole('button', { name: /^platform/i }),
      )

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Couldn’t load platforms.',
      )
    })

    it('show a one-liner in the genre picker drawer', async () => {
      mockFailingLists()
      const user = userEvent.setup()
      renderToolbar()

      await user.click(filtersButton())
      await user.click(await screen.findByRole('button', { name: /^genre/i }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Couldn’t load genres.',
      )
    })

    it('keep the "Platform" field in place of the desktop select', async () => {
      setViewportWidth(1280)
      mockFailingLists()
      renderToolbar()

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Couldn’t load platforms.',
      )
      const field = screen.getByRole('button', { name: 'Platform unavailable' })
      expect(field).toBeDisabled()
      expect(field).toHaveTextContent('Unavailable')
    })
  })
})
