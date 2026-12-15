import type { GameQuery } from '@/features/games/types'
import { cn, SuspenseQueryBoundary, useIsOnline } from '@/shared'
import { getErrorKind } from '@/shared/utilities'

import { GameGrid, GameGridSkeleton } from './game-grid'
import { GamesErrorPanel } from './games-error-panel'
import { GamesOfflineNotice, GamesOfflinePanel } from './games-offline'

/**
 * The games grid with its loading, error and offline states: the one place
 * the games page reports a failed request (see
 * docs/adr/0002-single-error-location-on-the-games-page.md).
 */
export function GamesResults({
  gameQuery,
  isPending,
  onClearFiltersAndSearch,
}: {
  /** The deferred query, so previous results stay visible while loading */
  gameQuery: GameQuery
  isPending: boolean
  /** Offered on error when a Filter or Search term is active. */
  onClearFiltersAndSearch: () => void
}) {
  const isOnline = useIsOnline()
  const hasFiltersOrSearch =
    gameQuery.genre !== null ||
    gameQuery.platform !== null ||
    gameQuery.search !== null

  return (
    <div
      aria-busy={isPending}
      className={cn(
        'flex-1 transition-opacity',
        isPending && 'opacity-60 delay-150',
      )}
    >
      <SuspenseQueryBoundary
        fallbackRender={({ error, resetErrorBoundary }) => {
          if (!isOnline && getErrorKind(error) === 'network')
            return <GamesOfflinePanel />

          return (
            <GamesErrorPanel
              error={error}
              onRetry={resetErrorBoundary}
              onClearFiltersAndSearch={
                hasFiltersOrSearch ? onClearFiltersAndSearch : undefined
              }
            />
          )
        }}
        // Offline, the request is paused, not failed: a skeleton would spin forever
        loadingFallback={
          isOnline ? <GameGridSkeleton /> : <GamesOfflinePanel />
        }
        // A new Game query retries without a manual "retry"; so does coming
        // back online
        resetKeys={[gameQuery, isOnline]}
      >
        {!isOnline && <GamesOfflineNotice />}
        <GameGrid gameQuery={gameQuery} />
      </SuspenseQueryBoundary>
    </div>
  )
}
