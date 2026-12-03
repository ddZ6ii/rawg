import { useGameQuery } from '@/features/games'
import { ThemeToggle, useIsMobile, useScrollToTopOnChange } from '@/shared'

import {
  AppBody,
  AppHeader,
  AppLayout,
  AppMain,
  AppSidebar,
  AppToolbar,
} from './app-layout'
import {
  GamesFilters,
  GamesHeading,
  GamesResults,
  GenresPanel,
  NavBar,
} from './components'
// PROTOTYPE (throwaway): mobile variants, branch prototype/mobile-filters
import { PrototypeSwitcher } from './prototype-mobile-filters/prototype-switcher'
import { useVariant } from './prototype-mobile-filters/use-variant'
import { VariantE, VariantF } from './prototype-mobile-filters/variant-e'
import {
  VariantA,
  VariantB,
  VariantC,
  VariantD,
} from './prototype-mobile-filters/variants'

const VARIANT_COMPONENTS = {
  A: VariantA,
  B: VariantB,
  C: VariantC,
  D: VariantD,
  E: VariantE,
  F: VariantF,
}

export function App() {
  const isMobile = useIsMobile()
  const proto = useVariant()

  const {
    gameQuery,
    deferredGameQuery,
    isPending,
    selectGenre,
    selectPlatform,
    selectSortOrder,
    setSearch,
  } = useGameQuery()

  // A new query shows a new list: start it from the top instead of keeping
  // the previous list's scroll position. Runs once the results have rendered.
  useScrollToTopOnChange(deferredGameQuery)

  const q = {
    gameQuery,
    deferredGameQuery,
    isPending,
    selectGenre,
    selectPlatform,
    selectSortOrder,
    setSearch,
  }
  if (isMobile) {
    const Variant = VARIANT_COMPONENTS[proto.variant]
    return (
      <>
        <Variant q={q} />
        <PrototypeSwitcher {...proto} />
      </>
    )
  }

  return (
    <AppLayout>
      <AppHeader>
        <NavBar />
        <ThemeToggle />
      </AppHeader>

      <AppBody>
        <AppSidebar>
          <GenresPanel
            selectedGenre={gameQuery.genre}
            onSelectGenre={selectGenre}
          />
        </AppSidebar>

        <AppMain>
          <AppToolbar>
            <GamesFilters
              gameQuery={gameQuery}
              isPending={isPending}
              onSearch={setSearch}
              onSelectPlatform={selectPlatform}
              onSelectSortOrder={selectSortOrder}
            />

            <GamesHeading gameQuery={deferredGameQuery} />
          </AppToolbar>

          <GamesResults gameQuery={deferredGameQuery} isPending={isPending} />
        </AppMain>
      </AppBody>
    </AppLayout>
  )
}
