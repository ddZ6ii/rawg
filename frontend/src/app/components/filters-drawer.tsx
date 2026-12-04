import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'

import type { Genre, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games'
import { GenrePicker } from '@/features/genres'
import {
  createPlatformsQueryOptions,
  PlatformPicker,
} from '@/features/platforms'
import {
  Badge,
  Button,
  CollapsibleLabelButton,
  cn,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerNested,
  DrawerTitle,
  DrawerTrigger,
  Spinner,
  SuspenseQueryBoundary,
  WidgetErrorFallback,
} from '@/shared'

// Picker drawers open at about half height and can be dragged to full
const SNAP_POINTS: (number | string)[] = [0.55, 1]

type Picker = 'platform' | 'genre'

/** Number of active filters: genre and platform only (see GLOSSARY.md). */
function countActiveFilters(gameQuery: GameQuery) {
  return [gameQuery.genre, gameQuery.platform].filter(Boolean).length
}

function FilterRow({
  label,
  value,
  onClick,
}: {
  label: string
  value: string
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      size={null} // cva skips size classes
      className="hover:bg-accent h-auto w-full justify-between rounded-lg p-4 text-left text-base font-normal whitespace-normal shadow-none"
    >
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground text-sm">{value}</span>
      </span>
      <ChevronRight aria-hidden className="text-muted-foreground size-5" />
    </Button>
  )
}

function PickerDrawer({
  open,
  onClose,
  title,
  description,
  errorMessage,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  description: string
  errorMessage: string
  children: React.ReactNode
}) {
  const [snapPoint, setSnapPoint] = useState<number | string | null>(
    SNAP_POINTS[0] ?? null,
  )
  const isFullHeight = snapPoint === SNAP_POINTS.at(-1)

  return (
    <DrawerNested
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) return
        onClose()
        setSnapPoint(SNAP_POINTS[0] ?? null)
      }}
      snapPoints={SNAP_POINTS}
      activeSnapPoint={snapPoint}
      setActiveSnapPoint={setSnapPoint}
    >
      <DrawerContent className="h-[96dvh] data-[vaul-drawer-direction=bottom]:max-h-[96dvh]">
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription className="sr-only">
            {description}
          </DrawerDescription>
        </DrawerHeader>
        {/* Scroll only at full height. Below it, a swipe resizes the drawer instead of fighting a scroll */}
        <div
          className={cn(
            'flex-1 px-4 pb-8',
            isFullHeight ? 'scrollbar-none overflow-y-auto' : 'overflow-hidden',
          )}
        >
          <SuspenseQueryBoundary
            fallback={(props) => (
              <WidgetErrorFallback
                message={errorMessage}
                className="text-sm"
                {...props}
              />
            )}
            loadingFallback={
              <div className="grid place-content-center py-8">
                <Spinner />
              </div>
            }
          >
            {children}
          </SuspenseQueryBoundary>
        </div>
      </DrawerContent>
    </DrawerNested>
  )
}

/**
 * "Filters" button with an active-filter count, opening a "Filter By"
 * drawer. Each filter opens a nested picker drawer; picking a value returns
 * to "Filter By" so another filter can be set.
 */
export function FiltersDrawer({
  gameQuery,
  showLabel,
  onSelectGenre,
  onSelectPlatform,
  onClearFilters,
}: {
  gameQuery: GameQuery
  showLabel: boolean
  onSelectGenre: (genre: Genre | null) => void
  onSelectPlatform: (platform: Platform | null) => void
  onClearFilters: () => void
}) {
  const queryClient = useQueryClient()
  const [isOpen, setIsOpen] = useState(false)
  const [picker, setPicker] = useState<Picker | null>(null)

  const count = countActiveFilters(gameQuery)

  const closePicker = () => {
    setPicker(null)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    setIsOpen(nextOpen)
    if (nextOpen) {
      // The platform list is only shown inside the nested drawer: load it upfront so the
      // drawer opens without a spinner (desktop loads it with its select)
      void queryClient
        .query(createPlatformsQueryOptions({ options: { ordering: 'name' } }))
        // Errors are swallowed: the drawer's own boundary shows and retries them
        .catch(() => undefined)
    }
  }

  return (
    <Drawer open={isOpen} onOpenChange={handleOpenChange}>
      <DrawerTrigger asChild>
        <CollapsibleLabelButton
          label="Filters"
          Icon={SlidersHorizontal}
          name={count > 0 ? `Filters, ${String(count)} active` : 'Filters'}
          showLabel={showLabel}
        >
          {count > 0 && (
            <Badge
              aria-hidden
              className="ml-1.5 h-4 min-w-4 rounded-full px-1 text-[10px] tabular-nums"
            >
              {count}
            </Badge>
          )}
        </CollapsibleLabelButton>
      </DrawerTrigger>

      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filter By</DrawerTitle>
          <DrawerDescription className="sr-only">
            Filter games by platform or genre
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex flex-col gap-2 px-4">
          <FilterRow
            label="Platform"
            value={gameQuery.platform?.name ?? 'All Platforms'}
            onClick={() => {
              setPicker('platform')
            }}
          />
          <FilterRow
            label="Genre"
            value={gameQuery.genre?.name ?? 'All Genres'}
            onClick={() => {
              setPicker('genre')
            }}
          />
        </div>

        <DrawerFooter className="flex-row pb-8">
          <Button
            variant="outline"
            className="flex-1"
            disabled={count === 0}
            onClick={onClearFilters}
          >
            Clear filters
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              setIsOpen(false)
            }}
          >
            Done
          </Button>
        </DrawerFooter>

        <PickerDrawer
          open={picker === 'platform'}
          onClose={closePicker}
          title="Platform"
          description="Filter games by platform"
          errorMessage="Couldn't load platforms."
        >
          <PlatformPicker
            selectedPlatform={gameQuery.platform}
            onSelectPlatform={(platform) => {
              onSelectPlatform(platform)
              closePicker()
            }}
          />
        </PickerDrawer>

        <PickerDrawer
          open={picker === 'genre'}
          onClose={closePicker}
          title="Genre"
          description="Filter games by genre"
          errorMessage="Couldn't load genres."
        >
          <GenrePicker
            selectedGenre={gameQuery.genre}
            onSelectGenre={(genre) => {
              onSelectGenre(genre)
              closePicker()
            }}
          />
        </PickerDrawer>
      </DrawerContent>
    </Drawer>
  )
}
