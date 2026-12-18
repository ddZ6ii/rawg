import { screen, within } from '@testing-library/react'

/** The cards of the games grid currently on screen. */
const gameItems = () =>
  within(screen.getByRole('list', { name: 'Games' })).getAllByRole('listitem')

/** The Load more button under the games grid; throws when absent. */
const loadMoreButton = () => screen.getByRole('button', { name: /Load more/ })

/** The Load more button under the games grid, or `null` when absent. */
const queryLoadMoreButton = () =>
  screen.queryByRole('button', { name: /Load more/ })

/** The games grid's wrapper, whose `aria-busy` marks a pending Game query. */
const gamesRegion = () =>
  screen.getByRole('list', { name: 'Games' }).closest('[aria-busy]')

export { gameItems, gamesRegion, loadMoreButton, queryLoadMoreButton }
