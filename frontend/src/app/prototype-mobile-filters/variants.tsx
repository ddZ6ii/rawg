// PROTOTYPE (throwaway): four mobile (<1024px) layouts for genres + filters.
// Question: where do genres, platform, sort and search live on mobile?
// Lives on branch prototype/mobile-filters only; never merge.
import { useSuspenseQuery } from '@tanstack/react-query'
import { ChevronDown, Menu, SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'

import type { Genre } from '@rawg/shared'

import {
  AppBody,
  AppHeader,
  AppLayout,
  AppMain,
  AppToolbar,
} from '../app-layout'
import {
  GamesFilters,
  GamesHeading,
  GamesResults,
  GenresPanel,
  NavBar,
} from '../components'
import type { useGameQuery } from '@/features/games'
import { paginatedGenresByName } from '@/features/genres/data'
import { createGenresQueryOptions } from '@/features/genres/services'
import { SelectPlatform } from '@/features/platforms'
import { SearchInput } from '@/features/search'
import { SortSelector } from '@/features/sorting'
import {
  Badge,
  Button,
  cn,
  getCroppedImage,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  ThemeToggle,
} from '@/shared'

type Q = ReturnType<typeof useGameQuery>

function useGenres() {
  return useSuspenseQuery(
    createGenresQueryOptions({
      initialData: paginatedGenresByName,
      options: { ordering: 'name' },
    }),
  ).data
}

function Shell({
  q,
  headerLeft,
  toolbar,
}: {
  q: Q
  headerLeft?: React.ReactNode
  toolbar: React.ReactNode
}) {
  return (
    <AppLayout>
      <AppHeader>
        <div className="flex items-center gap-2">
          {headerLeft}
          <NavBar />
        </div>
        <ThemeToggle />
      </AppHeader>
      <AppBody>
        <AppMain>
          <AppToolbar>
            {toolbar}
            <GamesHeading gameQuery={q.deferredGameQuery} />
          </AppToolbar>
          <GamesResults
            gameQuery={q.deferredGameQuery}
            isPending={q.isPending}
          />
        </AppMain>
      </AppBody>
    </AppLayout>
  )
}

/* ------------------------------------------------------------------ */
/* A: search stays visible; one "Filters" button opens a left sheet   */
/*    holding platform, sort and the full genre list.                 */
/* ------------------------------------------------------------------ */
export function VariantA({ q }: { q: Q }) {
  const [open, setOpen] = useState(false)
  const { gameQuery } = q
  const active = [
    gameQuery.genre,
    gameQuery.platform,
    gameQuery.ordering,
  ].filter(Boolean).length

  return (
    <Shell
      q={q}
      toolbar={
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <SearchInput isPending={q.isPending} onSearch={q.setSearch} />
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="relative">
                <SlidersHorizontal />
                Filters
                {active > 0 && (
                  <Badge className="h-5 min-w-5 rounded-full px-1 tabular-nums">
                    {active}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 gap-0">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
                <SheetDescription className="sr-only">
                  Platform, sort order and genre
                </SheetDescription>
              </SheetHeader>
              <div className="grid grid-cols-2 gap-2 border-b px-4 pb-4 [&_[data-slot=field]]:w-full [&_button]:w-full [&_button]:min-w-0">
                <SelectPlatform
                  selectedPlatform={gameQuery.platform}
                  onSelectPlatform={q.selectPlatform}
                />
                <SortSelector
                  sortOrder={gameQuery.ordering}
                  onSelectSortOrder={q.selectSortOrder}
                />
              </div>
              <div className="flex-1 overflow-y-auto px-2 pt-4">
                <GenresPanel
                  selectedGenre={gameQuery.genre}
                  onSelectGenre={(g) => {
                    q.selectGenre(g)
                    setOpen(false)
                  }}
                />
              </div>
              <SheetFooter className="border-t">
                <Button
                  onClick={() => {
                    setOpen(false)
                  }}
                >
                  Show games
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      }
    />
  )
}

/* ------------------------------------------------------------------ */
/* B: full-width search; a row of pills. Genre pill opens a bottom    */
/*    sheet with a 2-column image tile grid (thumb-reachable).        */
/* ------------------------------------------------------------------ */
function GenreTiles({
  selected,
  onSelect,
}: {
  selected: Genre | null
  onSelect: (g: Genre) => void
}) {
  const genres = useGenres()
  return (
    <div className="grid grid-cols-2 gap-2 overflow-y-auto px-4 pb-4 sm:grid-cols-3">
      {genres.map((g) => (
        <button
          key={g.id}
          type="button"
          onClick={() => {
            onSelect(g)
          }}
          className={cn(
            'relative h-20 overflow-hidden rounded-lg text-left ring-2 ring-transparent',
            selected?.id === g.id && 'ring-primary',
          )}
        >
          {g.image_background && (
            <img
              src={getCroppedImage(g.image_background)}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/10" />
          <span className="absolute bottom-2 left-2 text-sm font-semibold text-white">
            {g.name}
          </span>
        </button>
      ))}
    </div>
  )
}

export function VariantB({ q }: { q: Q }) {
  const [open, setOpen] = useState(false)
  const { gameQuery } = q
  return (
    <Shell
      q={q}
      toolbar={
        <div className="flex flex-col gap-2">
          <SearchInput isPending={q.isPending} onSearch={q.setSearch} />
          <div className="grid grid-cols-3 items-end gap-2 [&_[data-slot=field]]:w-full [&_button]:w-full [&_button]:min-w-0">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant={gameQuery.genre ? 'default' : 'outline'}
                  className="rounded-full"
                >
                  {gameQuery.genre?.name ?? 'Genre'}
                  <ChevronDown />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="max-h-[80dvh] gap-0 rounded-t-2xl"
              >
                <div className="bg-muted mx-auto mt-2 h-1.5 w-12 rounded-full" />
                <SheetHeader>
                  <SheetTitle>Pick a genre</SheetTitle>
                  <SheetDescription className="sr-only">
                    Filter games by genre
                  </SheetDescription>
                </SheetHeader>
                <GenreTiles
                  selected={gameQuery.genre}
                  onSelect={(g) => {
                    q.selectGenre(g)
                    setOpen(false)
                  }}
                />
              </SheetContent>
            </Sheet>
            <SelectPlatform
              selectedPlatform={gameQuery.platform}
              onSelectPlatform={q.selectPlatform}
            />
            <SortSelector
              sortOrder={gameQuery.ordering}
              onSelectSortOrder={q.selectSortOrder}
            />
          </div>
        </div>
      }
    />
  )
}

/* ------------------------------------------------------------------ */
/* C: no overlay at all. Genres become a horizontally scrolling chip  */
/*    strip in the sticky toolbar; everything always visible.         */
/* ------------------------------------------------------------------ */
function GenreChips({
  selected,
  onSelect,
}: {
  selected: Genre | null
  onSelect: (g: Genre) => void
}) {
  const genres = useGenres()
  return (
    <div className="-mx-(--gutter) flex snap-x [scrollbar-width:none] gap-2 overflow-x-auto px-(--gutter) pb-1">
      {genres.map((g) => {
        const isSel = selected?.id === g.id
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              onSelect(g)
            }}
            className={cn(
              'flex shrink-0 snap-start items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm whitespace-nowrap',
              isSel
                ? 'bg-primary text-primary-foreground border-primary'
                : 'text-muted-foreground',
            )}
          >
            {g.image_background && (
              <img
                src={getCroppedImage(g.image_background)}
                alt=""
                className="size-6 rounded-full object-cover"
              />
            )}
            {g.name}
            {isSel && <X className="size-3.5" />}
          </button>
        )
      })}
    </div>
  )
}

export function VariantC({ q }: { q: Q }) {
  const { gameQuery } = q
  return (
    <Shell
      q={q}
      toolbar={
        <div className="flex flex-col gap-2">
          <SearchInput isPending={q.isPending} onSearch={q.setSearch} />
          <div className="grid grid-cols-2 items-end gap-2 [&_[data-slot=field]]:w-full [&_button]:w-full [&_button]:min-w-0">
            <SelectPlatform
              selectedPlatform={gameQuery.platform}
              onSelectPlatform={q.selectPlatform}
            />
            <SortSelector
              sortOrder={gameQuery.ordering}
              onSelectSortOrder={q.selectSortOrder}
            />
          </div>
          <GenreChips selected={gameQuery.genre} onSelect={q.selectGenre} />
        </div>
      }
    />
  )
}

/* ------------------------------------------------------------------ */
/* D: genres are navigation: hamburger in the header opens the same   */
/*    sidebar as desktop in a left sheet. Filters stay inline.        */
/* ------------------------------------------------------------------ */
export function VariantD({ q }: { q: Q }) {
  const [open, setOpen] = useState(false)
  const { gameQuery } = q
  return (
    <Shell
      q={q}
      headerLeft={
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open genres">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 overflow-y-auto p-2 pt-4">
            <SheetHeader className="sr-only">
              <SheetTitle>Genres</SheetTitle>
              <SheetDescription>Filter games by genre</SheetDescription>
            </SheetHeader>
            <GenresPanel
              selectedGenre={gameQuery.genre}
              onSelectGenre={(g) => {
                q.selectGenre(g)
                setOpen(false)
              }}
            />
          </SheetContent>
        </Sheet>
      }
      toolbar={
        <div className="[&>div]:flex-wrap">
          <GamesFilters
            gameQuery={gameQuery}
            isPending={q.isPending}
            onSearch={q.setSearch}
            onSelectPlatform={q.selectPlatform}
            onSelectSortOrder={q.selectSortOrder}
          />
        </div>
      }
    />
  )
}
