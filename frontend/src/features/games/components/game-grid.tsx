import { useSuspenseQuery } from '@tanstack/react-query'

import type { GamesPaginatedResponse } from '@rawg/shared'

import { createGamesQueryOptions } from '@/features/games/services'
import type { GameQuery } from '@/features/games/types'
import { toGamesParams } from '@/features/games/utilities'

import { GameCard, GameCardSkeleton } from './game-card'

function selectGames(response: GamesPaginatedResponse) {
  return response.results
}

function GameGridContainer({ children }: React.PropsWithChildren) {
  return (
    <ul
      aria-label="Games"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(350px,100%),1fr))] gap-2 md:gap-6"
    >
      {children}
    </ul>
  )
}

function GameGrid({ gameQuery }: { gameQuery: GameQuery }) {
  const options = toGamesParams(gameQuery)

  const { data: games } = useSuspenseQuery(
    createGamesQueryOptions({
      options,
      select: selectGames,
    }),
  )

  if (games.length === 0) {
    return (
      <div className="grid h-full">
        <p className="text-muted-foreground">No games found.</p>
      </div>
    )
  }

  return (
    <GameGridContainer>
      {games.map((game) => (
        <li key={game.id}>
          <GameCard game={game} />
        </li>
      ))}
    </GameGridContainer>
  )
}

function GameGridSkeleton({ length = 20 }: { length?: number }) {
  return (
    <GameGridContainer>
      {Array.from({ length }).map((_, index) => (
        // eslint-disable-next-line react-x/no-array-index-key -- static-length skeleton placeholders, never reordered/added/removed individually
        <li key={index}>
          <GameCardSkeleton />
        </li>
      ))}
    </GameGridContainer>
  )
}

export { GameGrid, GameGridSkeleton }
