import {
  GamesFilters,
  GamesHeading,
  GamesResults,
  MobileGamesToolbar,
  useGameQuery,
} from '@/features/games'
import { GenresPanel } from '@/features/genres'
import { SearchInput } from '@/features/search'
import { AppBody, AppMain, AppSidebar, AppToolbar } from '@/routes/-components'
import { useIsMobile } from '@/shared'

export function GamesPage() {
  const isMobile = useIsMobile()

  const {
    gameQuery,
    deferredGameQuery,
    isPending,
    selectGenre,
    selectPlatform,
    selectSortOrder,
    setSearch,
    clearSearch,
    clearFilters,
    traversalKey,
  } = useGameQuery()

  // Keyed on Back/Forward so a move resets the draft and drops a pending commit
  const searchBox = (
    <SearchInput
      key={traversalKey}
      hideLabel={isMobile}
      isPending={isPending}
      value={gameQuery.search}
      onClear={clearSearch}
      onSearch={setSearch}
    />
  )

  return (
    <AppBody>
      {!isMobile && (
        <AppSidebar>
          <GenresPanel
            selectedGenre={gameQuery.genre}
            onSelectGenre={selectGenre}
          />
        </AppSidebar>
      )}

      <AppMain>
        <AppToolbar>
          {isMobile ? (
            <MobileGamesToolbar
              gameQuery={gameQuery}
              searchBox={searchBox}
              onSelectGenre={selectGenre}
              onSelectPlatform={selectPlatform}
              onSelectSortOrder={selectSortOrder}
              onClearFilters={clearFilters}
            />
          ) : (
            <GamesFilters
              gameQuery={gameQuery}
              searchBox={searchBox}
              onSelectPlatform={selectPlatform}
              onSelectSortOrder={selectSortOrder}
            />
          )}

          <GamesHeading gameQuery={deferredGameQuery} />
        </AppToolbar>

        <GamesResults gameQuery={deferredGameQuery} isPending={isPending} />
      </AppMain>
    </AppBody>
  )
}
