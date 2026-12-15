import type { GameQuery, GameQueryActions } from '@/features/games/types'
import {
  SelectPlatform,
  SelectPlatformErrorPrototype,
  SelectPlatformSkeleton,
} from '@/features/platforms'
import { SortSelector } from '@/features/sorting'
import { SuspenseQueryBoundary, useProto, WidgetErrorFallback } from '@/shared'

type DesktopGamesControlsProps = {
  actions: GameQueryActions
  gameQuery: GameQuery
}

export function DesktopGamesControls({
  actions,
  gameQuery,
}: DesktopGamesControlsProps) {
  const anyProto = useProto()
  // Static initialData covers fetch failures: only a render bug ("unknown") reaches this slot
  const proto =
    anyProto?.scenario === 'unknown' && !anyProto.offline ? anyProto : null
  return (
    <>
      {proto ? (
        <SelectPlatformErrorPrototype proto={proto} />
      ) : (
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
      )}

      <SortSelector
        sortOrder={gameQuery.sortOrder}
        onSelectSortOrder={actions.selectSortOrder}
      />
    </>
  )
}
