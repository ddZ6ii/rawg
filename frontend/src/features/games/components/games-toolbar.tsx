import { useState } from 'react'

import type { GameQuery, GameQueryActions } from '@/features/games/types'
import { SearchInput } from '@/features/search'
import { cn, useIsMobile } from '@/shared'

import { DesktopGamesControls } from './desktop-games-controls'
import { MobileGamesControls } from './mobile-games-controls'

type GamesToolbarProps = {
  actions: GameQueryActions
  gameQuery: GameQuery
  isPending: boolean
  traversalKey: number
}

export function GamesToolbar({
  actions,
  gameQuery,
  isPending,
  traversalKey,
}: GamesToolbarProps) {
  const isMobile = useIsMobile()
  const [isSearchFocused, setIsSearchFocused] = useState(false)

  return (
    <div
      className={cn(
        'flex items-start gap-2',
        // Switched on `isMobile`, not `md:`, so the row matches the controls
        // (1024px cut-over). Padding top stops the focus ring from being clipped
        isMobile ? 'pt-1' : 'justify-end',
      )}
    >
      <div
        className="min-w-0 flex-1"
        // Tracked in both layouts: the box stays focused across a layout
        // switch, and the mobile labels must see it
        onFocus={() => {
          setIsSearchFocused(true)
        }}
        // Focus moving to the clear button blurs then refocuses within the
        // same task, so the labels don't flicker
        onBlur={() => {
          setIsSearchFocused(false)
        }}
      >
        <SearchInput
          // Keyed on Back/Forward so a move resets the draft and drops a
          // pending commit
          key={traversalKey}
          hideLabel={isMobile}
          isPending={isPending}
          value={gameQuery.search}
          onClear={actions.clearSearch}
          onSearch={actions.setSearch}
        />
      </div>

      {isMobile ? (
        <MobileGamesControls
          actions={actions}
          gameQuery={gameQuery}
          isSearchFocused={isSearchFocused}
        />
      ) : (
        <DesktopGamesControls actions={actions} gameQuery={gameQuery} />
      )}
    </div>
  )
}
