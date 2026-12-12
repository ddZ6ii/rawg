import type { useGameQuery } from '@/features/games/hooks'
import type { GameQuery } from '@/features/games/types'
import { SortMenu } from '@/features/sorting'
import { useIsMobile } from '@/shared'

import { FiltersDrawer } from './filters-drawer'

// Below this width the buttons are always icon-only
const NARROW_BREAKPOINT = 360
// From this width (tablets) the labels stay even while searching
const TABLET_BREAKPOINT = 768

type MobileGamesControlsProps = Pick<
  ReturnType<typeof useGameQuery>,
  'actions'
> & {
  gameQuery: GameQuery
  isSearchFocused: boolean
}

export function MobileGamesControls({
  actions,
  gameQuery,
  isSearchFocused,
}: MobileGamesControlsProps) {
  const isNarrow = useIsMobile(NARROW_BREAKPOINT)
  const isBelowTablet = useIsMobile(TABLET_BREAKPOINT)
  const showLabel = !isNarrow && (!isBelowTablet || !isSearchFocused)

  return (
    <>
      <FiltersDrawer
        gameQuery={gameQuery}
        showLabel={showLabel}
        onSelectGenre={actions.selectGenre}
        onSelectPlatform={actions.selectPlatform}
        onClearFilters={actions.clearFilters}
      />

      <SortMenu
        sortOrder={gameQuery.sortOrder}
        onSelectSortOrder={actions.selectSortOrder}
        showLabel={showLabel}
      />
    </>
  )
}
