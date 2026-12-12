import { screen } from '@testing-library/react'
import { http } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import { createGame, renderWithRouter } from '@/tests/utilities'

import { setupIndexRoute } from './helpers'

// Behaviours of `/` are split by topic: <topic>.test.tsx in this folder

describe('/', () => {
  setupIndexRoute()

  describe('UI elements are displayed', () => {
    it('shows the navbar', async () => {
      renderWithRouter('/')
      expect(
        await screen.findByRole('navigation', { name: /main/i }),
      ).toBeInTheDocument()
    })

    it('shows the games heading', async () => {
      renderWithRouter('/')
      expect(
        await screen.findByRole('heading', { name: /all games/i }),
      ).toBeInTheDocument()
    })

    it('shows the games results', async () => {
      server.use(
        http.get(API_PATHS.games, paginated([createGame({ name: 'Celeste' })])),
      )
      renderWithRouter('/')

      // The loading skeleton is a "Games" list too: wait for the game first
      const game = await screen.findByRole('heading', { name: 'Celeste' })
      expect(screen.getByRole('list', { name: /games/i })).toContainElement(
        game,
      )
    })
  })
})
