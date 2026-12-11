import { waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import {
  renderWithRouter,
  setViewportWidth,
  trackGamesRequests,
} from '@/tests/utilities'

import {
  clearFiltersFromDrawer,
  findPageHeading,
  findSearchBox,
  goBack,
  setupIndexRoute,
} from './-index.test-helpers'

describe('/', () => {
  setupIndexRoute()

  describe('clear filters', () => {
    it('removes genre and platform from the URL and keeps the sort order, in one history entry', async () => {
      setViewportWidth(390)
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      const { router } = renderWithRouter(
        '/?genre=action&platform=pc&sort=name',
      )
      await findPageHeading('Action for PC')

      await clearFiltersFromDrawer(user)

      await waitFor(() => {
        expect(router.state.location.href).toBe('/?sort=name')
      })
      expect(router.history.length).toBe(2)
      expect(await findPageHeading('All Games')).toBeInTheDocument()
      await waitFor(() => {
        const lastRequest = requests.at(-1)
        expect(lastRequest?.has('genres')).toBe(false)
        expect(lastRequest?.has('parent_platforms')).toBe(false)
        expect(lastRequest?.get('ordering')).toBe('name')
      })
    })

    it('keeps the search term', async () => {
      setViewportWidth(390)
      const user = userEvent.setup()
      renderWithRouter('/?genre=action&platform=pc')

      await user.type(await findSearchBox(), 'zelda')
      await findPageHeading('Action for PC matching "zelda"')

      await clearFiltersFromDrawer(user)

      expect(
        await findPageHeading('All Games matching "zelda"'),
      ).toBeInTheDocument()
    })

    it('can be undone with Back, restoring genre and platform', async () => {
      setViewportWidth(390)
      const user = userEvent.setup()
      const { router } = renderWithRouter(
        '/?genre=action&platform=pc&sort=name',
      )

      await clearFiltersFromDrawer(user)
      await waitFor(() => {
        expect(router.state.location.href).toBe('/?sort=name')
      })

      goBack(router)

      await waitFor(() => {
        expect(router.state.location.href).toBe(
          '/?genre=action&platform=pc&sort=name',
        )
      })
      expect(await findPageHeading('Action for PC')).toBeInTheDocument()
    })
  })
})
