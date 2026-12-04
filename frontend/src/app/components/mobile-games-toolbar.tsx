import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import type { GamesSortOrders, Genre, Platform } from '@rawg/shared'

import { FiltersDrawer } from './filters-drawer'
import type { GameQuery } from '@/features/games'
import { createPlatformsQueryOptions } from '@/features/platforms'
import { SearchInput } from '@/features/search'
import { SortMenu } from '@/features/sorting'
import { useIsMobile } from '@/shared'

// Below this width the buttons are always icon-only
const NARROW_BREAKPOINT = 360
// From this width (tablets) the labels stay even while searching
const TABLET_BREAKPOINT = 768

/**
 * Mobile replacement for the genre sidebar and `GamesFilters`: one row with
 * the search field, an "Order by" menu and a "Filters" drawer. On phones the
 * button labels collapse to icons while the search field has focus, giving
 * it room.
 */
export function MobileGamesToolbar({
  gameQuery,
  isPending,
  onSearch,
  onSelectGenre,
  onSelectPlatform,
  onSelectSortOrder,
  onClearFilters,
}: {
  gameQuery: GameQuery
  isPending: boolean
  onSearch: (search: string | null) => void
  onSelectGenre: (genre: Genre | null) => void
  onSelectPlatform: (platform: Platform | null) => void
  onSelectSortOrder: (ordering: GamesSortOrders | null) => void
  onClearFilters: () => void
}) {
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const isNarrow = useIsMobile(NARROW_BREAKPOINT)
  const isTablet = !useIsMobile(TABLET_BREAKPOINT)
  const showLabel = !isNarrow && (isTablet || !isSearchFocused)

  // The platform list is only shown inside a drawer: load it upfront so the
  // drawer opens without a spinner (desktop loads it with its select)
  const queryClient = useQueryClient()
  useEffect(() => {
    // Errors are swallowed: the drawer's own boundary shows and retries them
    queryClient
      .query(createPlatformsQueryOptions({ options: { ordering: 'name' } }))
      .catch(() => undefined)
  }, [queryClient])

  return (
    <div className="flex items-start gap-2">
      <div
        className="min-w-0 flex-1"
        onFocus={() => {
          setIsSearchFocused(true)
        }}
        // Focus moving to the clear button blurs then refocuses within the
        // same task, so the labels don't flicker
        onBlur={() => {
          setIsSearchFocused(false)
        }}
      >
        <SearchInput hideLabel isPending={isPending} onSearch={onSearch} />
      </div>

      <SortMenu
        sortOrder={gameQuery.ordering}
        onSelectSortOrder={onSelectSortOrder}
        showLabel={showLabel}
      />
      <FiltersDrawer
        gameQuery={gameQuery}
        showLabel={showLabel}
        onSelectGenre={onSelectGenre}
        onSelectPlatform={onSelectPlatform}
        onClearFilters={onClearFilters}
      />
    </div>
  )
}
