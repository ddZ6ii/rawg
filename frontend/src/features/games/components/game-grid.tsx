import {
  type InfiniteData,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query'

import type { Game, GamesPaginatedResponse } from '@rawg/shared'

import { createGamesInfiniteQueryOptions } from '@/features/games/services'
import type { GameQuery } from '@/features/games/types'
import { GAMES_PAGE_SIZE, toGamesParams } from '@/features/games/utilities'
import { cn } from '@/shared'

import { GameCard, GameCardSkeleton } from './game-card'
import { InfiniteScrollFooter } from './infinite-scroll-footer'

const selectGames = (
  data: InfiniteData<GamesPaginatedResponse, number>,
): Game[] => data.pages.flatMap((page) => page.results)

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

function GameGrid({
  isPending,
  gameQuery,
}: {
  isPending: boolean
  gameQuery: GameQuery
}) {
  const { data: games } = useSuspenseInfiniteQuery(
    createGamesInfiniteQueryOptions({
      options: toGamesParams(gameQuery),
      select: selectGames,
    }),
  )

  return (
    <div
      aria-busy={isPending}
      className={cn('transition-opacity', isPending && 'opacity-60 delay-150')}
    >
      {games.length === 0 ? (
        <p className="text-muted-foreground">No games found.</p>
      ) : (
        <>
          <GameGridContainer>
            {games.map((game) => (
              <li key={game.id}>
                <GameCard game={game} />
              </li>
            ))}
          </GameGridContainer>

          <InfiniteScrollFooter gameQuery={gameQuery} isPending={isPending} />
        </>
      )}
    </div>
  )
}

function GameGridSkeleton({ length = GAMES_PAGE_SIZE }: { length?: number }) {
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
