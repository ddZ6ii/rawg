import { screen, within } from '@testing-library/react'

/** The cards of the games grid currently on screen. */
const gameItems = () =>
  within(screen.getByRole('list', { name: 'Games' })).getAllByRole('listitem')

/** The games grid's wrapper, whose `aria-busy` marks a pending Game query. */
const gamesRegion = () =>
  screen.getByRole('list', { name: 'Games' }).closest('[aria-busy]')

export { gameItems, gamesRegion }
