import {
  GamesFilters,
  GamesHeading,
  GamesResults,
  MobileGamesToolbar,
  useGameQuery,
} from '@/features/games'
import { GenresPanel } from '@/features/genres'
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
    clearFilters,
  } = useGameQuery()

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
              isPending={isPending}
              onSearch={setSearch}
              onSelectGenre={selectGenre}
              onSelectPlatform={selectPlatform}
              onSelectSortOrder={selectSortOrder}
              onClearFilters={clearFilters}
            />
          ) : (
            <GamesFilters
              gameQuery={gameQuery}
              isPending={isPending}
              onSearch={setSearch}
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
