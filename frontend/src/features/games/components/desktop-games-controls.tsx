import type { useGameQuery } from '@/features/games/hooks'
import type { GameQuery } from '@/features/games/types'
import { SelectPlatform, SelectPlatformSkeleton } from '@/features/platforms'
import { SortSelector } from '@/features/sorting'
import { SuspenseQueryBoundary, WidgetErrorFallback } from '@/shared'

type DesktopGameControlsProps = Pick<
  ReturnType<typeof useGameQuery>,
  'actions'
> & {
  gameQuery: GameQuery
}

export function DesktopGamesControls({
  actions,
  gameQuery,
}: DesktopGameControlsProps) {
  return (
    <>
      <SuspenseQueryBoundary
        fallback={(props) => (
          <WidgetErrorFallback
            {...props}
            message="Couldn't load platforms."
            className="mr-2 self-end text-sm"
          />
        )}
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
