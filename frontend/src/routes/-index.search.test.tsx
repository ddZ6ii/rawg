import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderWithRouter, trackGamesRequests } from '@/tests/utilities'

import { genreButton, setupIndexRoute } from './-index.test-helpers'

describe('/', () => {
  setupIndexRoute()

  // The Search term stays in memory until #79. These cover what the
  // router-backed useGameQuery must keep doing.
  describe('search term kept in memory', () => {
    it('searches for the typed term', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      renderWithRouter('/')

      await user.type(
        await screen.findByRole('searchbox', { name: 'Search' }),
        'zelda',
      )

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'All Games matching "zelda"',
        }),
      ).toBeInTheDocument()
      expect(requests.at(-1)?.get('search')).toBe('zelda')
    })

    it('keeps the search term when the URL keys change', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      const { router } = renderWithRouter('/?platform=pc&sort=name')

      await user.type(
        await screen.findByRole('searchbox', { name: 'Search' }),
        'zelda',
      )
      await screen.findByRole('heading', {
        level: 1,
        name: 'All Games for PC matching "zelda"',
      })

      await user.click(genreButton('Action'))

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Action for PC matching "zelda"',
        }),
      ).toBeInTheDocument()

      expect(router.state.location.search).toEqual({
        genre: 'action',
        platform: 'pc',
        sort: 'name',
      })

      const lastRequest = requests.at(-1)
      expect(lastRequest?.get('genres')).toBe('4')
      expect(lastRequest?.get('parent_platforms')).toBe('1')
      expect(lastRequest?.get('ordering')).toBe('name')
      expect(lastRequest?.get('search')).toBe('zelda')
    })
  })
})
