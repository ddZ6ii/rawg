import { type ReactNode, useState } from 'react'

import type { GamesSortOrder, Genre, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games/types'
import { SortMenu } from '@/features/sorting'
import { useIsMobile } from '@/shared'

import { FiltersDrawer } from './filters-drawer'

// Below this width the buttons are always icon-only
const NARROW_BREAKPOINT = 360
// From this width (tablets) the labels stay even while searching
const TABLET_BREAKPOINT = 768

export function MobileGamesToolbar({
  gameQuery,
  searchBox,
  onSelectGenre,
  onSelectPlatform,
  onSelectSortOrder,
  onClearFilters,
}: {
  gameQuery: GameQuery
  /** The search box; its focus collapses the button labels on phones. */
  searchBox: ReactNode
  onSelectGenre: (genre: Genre | null) => void
  onSelectPlatform: (platform: Platform | null) => void
  onSelectSortOrder: (sortOrder: GamesSortOrder | null) => void
  onClearFilters: () => void
}) {
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const isNarrow = useIsMobile(NARROW_BREAKPOINT)
  const isBelowTablet = useIsMobile(TABLET_BREAKPOINT)
  const showLabel = !isNarrow && (!isBelowTablet || !isSearchFocused)

  return (
    // Padding top stops the focus ring from being clipped
    <div className="flex items-start gap-2 pt-1">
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
        {searchBox}
      </div>

      <FiltersDrawer
        gameQuery={gameQuery}
        showLabel={showLabel}
        onSelectGenre={onSelectGenre}
        onSelectPlatform={onSelectPlatform}
        onClearFilters={onClearFilters}
      />

      <SortMenu
        sortOrder={gameQuery.sortOrder}
        onSelectSortOrder={onSelectSortOrder}
        showLabel={showLabel}
      />
    </div>
  )
}
