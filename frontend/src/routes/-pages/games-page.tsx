import {
  GamesHeading,
  GamesResults,
  GamesToolbar,
  useGameQuery,
} from '@/features/games'
import { GenresPanel } from '@/features/genres'
import { AppBody, AppMain, AppSidebar, AppToolbar } from '@/routes/-components'
import { PrototypeSwitcher, useIsMobile } from '@/shared'

export function GamesPage() {
  const isMobile = useIsMobile()
  const { actions, gameQuery, deferredGameQuery, isPending, traversalKey } =
    useGameQuery()

  return (
    <>
      <AppBody>
        {!isMobile && (
          <AppSidebar>
            <GenresPanel
              selectedGenre={gameQuery.genre}
              onSelectGenre={actions.selectGenre}
            />
          </AppSidebar>
        )}

        <AppMain>
          <AppToolbar>
            <GamesToolbar
              actions={actions}
              gameQuery={gameQuery}
              isPending={isPending}
              traversalKey={traversalKey}
            />
            <GamesHeading gameQuery={deferredGameQuery} />
          </AppToolbar>

          <GamesResults gameQuery={deferredGameQuery} isPending={isPending} />
        </AppMain>
      </AppBody>
      <PrototypeSwitcher />
    </>
  )
}
