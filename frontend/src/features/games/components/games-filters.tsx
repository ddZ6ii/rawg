import type { ReactNode } from 'react'

import type { GamesSortOrders, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games/types'
import { SelectPlatform, SelectPlatformSkeleton } from '@/features/platforms'
import { SortSelector } from '@/features/sorting'
import { SuspenseQueryBoundary, WidgetErrorFallback } from '@/shared'

export function GamesFilters({
  gameQuery,
  searchBox,
  onSelectPlatform,
  onSelectSortOrder,
}: {
  gameQuery: GameQuery
  /** The search box, placed first in the row. */
  searchBox: ReactNode
  onSelectPlatform: (platform: Platform | null) => void
  onSelectSortOrder: (ordering: GamesSortOrders | null) => void
}) {
  return (
    <div className="flex items-start justify-end gap-2">
      {searchBox}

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
          onSelectPlatform={onSelectPlatform}
        />
      </SuspenseQueryBoundary>

      <SortSelector
        sortOrder={gameQuery.ordering}
        onSelectSortOrder={onSelectSortOrder}
      />
    </div>
  )
}
