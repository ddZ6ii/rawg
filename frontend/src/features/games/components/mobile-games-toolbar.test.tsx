import { queryOptions } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Genre, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games/types'
import { createGenresQueryOptions } from '@/features/genres/services'
import { createPlatformsQueryOptions } from '@/features/platforms/services'
import {
  createGenre,
  createPlatform,
  RenderWithProvider,
} from '@/tests/utilities'

import { MobileGamesToolbar } from './mobile-games-toolbar'

vi.mock('@/features/genres/services', () => ({
  createGenresQueryOptions: vi.fn(),
}))
vi.mock('@/features/platforms/services', () => ({
  createPlatformsQueryOptions: vi.fn(),
}))

const action = createGenre({ id: 4, name: 'Action' })
const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })

const EMPTY_QUERY: GameQuery = {
  genre: null,
  platform: null,
  search: null,
  ordering: null,
}

/** Makes `max-width` media queries match as if the viewport were `width`. */
function setViewportWidth(width: number) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    const maxWidth = /max-width:\s*(\d+)px/.exec(query)?.[1]
    return {
      matches: maxWidth !== undefined && width <= Number(maxWidth),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }
  })
}

function renderToolbar(gameQuery: Partial<GameQuery> = {}) {
  const handlers = {
    onSearch: vi.fn(),
    onSelectGenre: vi.fn(),
    onSelectPlatform: vi.fn(),
    onSelectSortOrder: vi.fn(),
    onClearFilters: vi.fn(),
  }
  render(
    <MobileGamesToolbar
      gameQuery={{ ...EMPTY_QUERY, ...gameQuery }}
      isPending={false}
      {...handlers}
    />,
    { wrapper: RenderWithProvider },
  )
  return handlers
}

const orderByButton = () => screen.getByRole('button', { name: /^order by/i })
const filtersButton = () => screen.getByRole('button', { name: /^filters/i })
const searchbox = () => screen.getByRole('searchbox', { name: 'Search' })

function expectLabels(visible: boolean) {
  expect(orderByButton()).toHaveAttribute('data-show-label', String(visible))
  expect(filtersButton()).toHaveAttribute('data-show-label', String(visible))
}

describe('MobileGamesToolbar', () => {
  beforeEach(() => {
    vi.mocked(createGenresQueryOptions).mockReturnValue(
      queryOptions({
        queryKey: ['genres', 'test'],
        queryFn: () => Promise.resolve([action] as Genre[]),
      }) as unknown as ReturnType<typeof createGenresQueryOptions>,
    )
    vi.mocked(createPlatformsQueryOptions).mockReturnValue(
      queryOptions({
        queryKey: ['platforms', 'test'],
        queryFn: () => Promise.resolve([pc] as Platform[]),
      }) as unknown as ReturnType<typeof createPlatformsQueryOptions>,
    )
  })

  afterEach(() => {
    setViewportWidth(1024)
  })

  describe('button labels', () => {
    it('on phones, collapse while the search field has focus', () => {
      setViewportWidth(390)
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
      setViewportWidth(390)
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
      setViewportWidth(390)
      renderToolbar()

      for (const button of [orderByButton, filtersButton]) {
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

    it('load the platform list as soon as the drawer opens', async () => {
      const queryFn = vi.fn(() => Promise.resolve([pc] as Platform[]))
      vi.mocked(createPlatformsQueryOptions).mockReturnValue(
        queryOptions({
          queryKey: ['platforms', 'prefetch-test'],
          queryFn,
        }) as unknown as ReturnType<typeof createPlatformsQueryOptions>,
      )
      const user = userEvent.setup()
      renderToolbar()

      await user.click(filtersButton())

      await waitFor(() => {
        expect(queryFn).toHaveBeenCalledOnce()
      })
      expect(createPlatformsQueryOptions).toHaveBeenCalledWith({
        options: { ordering: 'name' },
      })
      expect(
        screen.queryByRole('dialog', { name: 'Platform' }),
      ).not.toBeInTheDocument()
    })

    it('name the button with the active filter count', () => {
      renderToolbar({ genre: action, platform: pc, search: 'zelda' })

      expect(filtersButton()).toHaveAccessibleName('Filters, 2 active')
    })

    it('name the button plainly when no filter is active', () => {
      renderToolbar({ search: 'zelda', ordering: 'name' })

      expect(filtersButton()).toHaveAccessibleName('Filters')
    })

    it('show current values in the "Filter By" drawer', async () => {
      const user = userEvent.setup()
      renderToolbar({ platform: pc })

      await user.click(filtersButton())
      const drawer = await screen.findByRole('dialog', { name: 'Filter By' })

      expect(
        within(drawer).getByRole('button', { name: /platform/i }),
      ).toHaveTextContent('PC')
      expect(
        within(drawer).getByRole('button', { name: /genre/i }),
      ).toHaveTextContent('All Genres')
    })

    it('clear only via an enabled "Clear filters" button', async () => {
      const user = userEvent.setup()
      const { onClearFilters } = renderToolbar({ genre: action })

      await user.click(filtersButton())
      await user.click(
        await screen.findByRole('button', { name: 'Clear filters' }),
      )

      expect(onClearFilters).toHaveBeenCalledOnce()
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
      const { onSelectPlatform } = renderToolbar()

      await user.click(filtersButton())
      await user.click(await screen.findByRole('button', { name: /platform/i }))
      await user.click(await screen.findByRole('button', { name: 'PC' }))

      expect(onSelectPlatform).toHaveBeenCalledWith(pc)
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
      const { onSelectGenre } = renderToolbar()

      await user.click(filtersButton())
      await user.click(await screen.findByRole('button', { name: /genre/i }))
      await user.click(await screen.findByRole('button', { name: 'Action' }))

      expect(onSelectGenre).toHaveBeenCalledWith(action)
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
      const { onSelectGenre } = renderToolbar({ genre: action })

      await user.click(filtersButton())
      await user.click(await screen.findByRole('button', { name: /^genre/i }))
      await user.click(await screen.findByRole('button', { name: 'Action' }))

      expect(onSelectGenre).toHaveBeenCalledExactlyOnceWith(action)
      await waitFor(() => {
        expect(
          screen.queryByRole('dialog', { name: 'Genre' }),
        ).not.toBeInTheDocument()
      })
    })
  })
})
