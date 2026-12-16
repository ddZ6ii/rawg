import type { FallbackProps } from 'react-error-boundary'

import type { GameQuery, GameQueryActions } from '@/features/games/types'
import {
  SelectPlatform,
  SelectPlatformError,
  SelectPlatformSkeleton,
} from '@/features/platforms'
import { SortSelector } from '@/features/sorting'
import { SuspenseQueryBoundary } from '@/shared'

type DesktopGamesControlsProps = {
  actions: GameQueryActions
  gameQuery: GameQuery
}

function SelectPlatformErrorFallback({
  error,
  resetErrorBoundary,
}: FallbackProps) {
  return <SelectPlatformError error={error} onRetry={resetErrorBoundary} />
}

export function DesktopGamesControls({
  actions,
  gameQuery,
}: DesktopGamesControlsProps) {
  return (
    <>
      <SuspenseQueryBoundary
        FallbackComponent={SelectPlatformErrorFallback}
        loadingFallback={<SelectPlatformSkeleton />}
      >
        <SelectPlatform
          selectedPlatform={gameQuery.platform}
          onSelectPlatform={actions.selectPlatform}
        />
      </SuspenseQueryBoundary>

      <SortSelector
        sortOrder={gameQuery.sortOrder}
        onSelectSortOrder={actions.selectSortOrder}
      />
    </>
  )
}
