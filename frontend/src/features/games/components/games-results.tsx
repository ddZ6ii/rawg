import type { GameQuery } from '@/features/games/types'
import {
  cn,
  SuspenseQueryBoundary,
  useProto,
  WidgetErrorFallback,
} from '@/shared'

import { GameGrid, GameGridSkeleton } from './game-grid'
import { GamesResultsErrorPrototype } from './games-results.prototype'

export function GamesResults({
  gameQuery,
  isPending,
}: {
  /** The deferred query, so previous results stay visible while loading */
  gameQuery: GameQuery
  isPending: boolean
}) {
  const proto = useProto()
  if (proto)
    return (
      <div className="flex-1">
        <GamesResultsErrorPrototype
          proto={proto}
          hasQuery={Boolean(
            gameQuery.genre ?? gameQuery.platform ?? gameQuery.search,
          )}
        />
      </div>
    )

  return (
    <div
      aria-busy={isPending}
      className={cn(
        'flex-1 transition-opacity',
        isPending && 'opacity-60 delay-150',
      )}
    >
      <SuspenseQueryBoundary
        fallback={(props) => (
          <WidgetErrorFallback
            message="Couldn't load games."
            className="h-full place-content-start"
            {...props}
          />
        )}
        loadingFallback={<GameGridSkeleton />}
        // Changing a filter after an error retries without a manual "retry"
        resetKeys={[gameQuery]}
      >
        <GameGrid gameQuery={gameQuery} />
      </SuspenseQueryBoundary>
    </div>
  )
}
