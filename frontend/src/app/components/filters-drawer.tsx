import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'

import type { Genre, Platform } from '@rawg/shared'

import type { GameQuery } from '@/features/games'
import { ALL_GENRES_LABEL, GenrePicker } from '@/features/genres'
import {
  ALL_PLATFORMS_LABEL,
  createPlatformsQueryOptions,
  PlatformPicker,
} from '@/features/platforms'
import {
  Badge,
  Button,
  cn,
  CollapsibleLabelButton,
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

// vaul always slides its drawers and injects its CSS after ours, hence `!`
const REDUCED_MOTION =
  'motion-reduce:animate-none! motion-reduce:transition-none!'

type Picker = 'platform' | 'genre'

/** Number of active filters: genre and platform only (see GLOSSARY.md). */
function countActiveFilters(gameQuery: GameQuery) {
  return [gameQuery.genre, gameQuery.platform].filter(Boolean).length
}

function FilterRow({
  label,
  value,
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'children'> & {
  label: string
  value: string
}) {
  return (
    <Button
      type="button"
      variant="outline"
      {...props}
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

/** Nested drawer opened by its own "Filter By" row. */
function PickerDrawer({
  open,
  onOpenChange,
  title,
  value,
  description,
  errorMessage,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Row label and drawer title. */
  title: string
  /** Current value shown on the row. */
  value: string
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
      // vaul leaves focus on the trigger by default; move it in, as a dialog
      // should. Not the DOM autoFocus attribute the rule targets
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        if (!nextOpen) setSnapPoint(SNAP_POINTS[0] ?? null)
      }}
      snapPoints={SNAP_POINTS}
      activeSnapPoint={snapPoint}
      setActiveSnapPoint={setSnapPoint}
    >
      {/* A real trigger: closing the drawer returns focus to it */}
      <DrawerTrigger asChild>
        <FilterRow label={title} value={value} />
      </DrawerTrigger>

      <DrawerContent
        className={cn(
          'h-[96dvh] data-[vaul-drawer-direction=bottom]:max-h-[96dvh]',
          REDUCED_MOTION,
        )}
      >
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
    <Drawer
      // Same as the picker drawers: move focus into the drawer on open
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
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
              className="bg-brand text-brand-foreground ml-1.5 h-4 min-w-4 rounded-full px-1 text-[10px] tabular-nums"
            >
              {count}
            </Badge>
          )}
        </CollapsibleLabelButton>
      </DrawerTrigger>

      <DrawerContent className={REDUCED_MOTION}>
        <DrawerHeader>
          <DrawerTitle>Filter By</DrawerTitle>
          <DrawerDescription className="sr-only">
            Filter games by platform or genre
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex flex-col gap-2 px-4">
          <PickerDrawer
            open={picker === 'platform'}
            onOpenChange={(nextOpen) => {
              setPicker(nextOpen ? 'platform' : null)
            }}
            title="Platform"
            value={gameQuery.platform?.name ?? ALL_PLATFORMS_LABEL}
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
            onOpenChange={(nextOpen) => {
              setPicker(nextOpen ? 'genre' : null)
            }}
            title="Genre"
            value={gameQuery.genre?.name ?? ALL_GENRES_LABEL}
            description="Filter games by genre"
            errorMessage="Couldn't load genres."
          >
            <GenrePicker
              selectedGenre={gameQuery.genre}
              onSelectGenre={(genre) => {
                // Selecting the current genre again would clear it (see useGameQuery)
                if (genre?.id !== gameQuery.genre?.id) onSelectGenre(genre)
                closePicker()
              }}
            />
          </PickerDrawer>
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
      </DrawerContent>
    </Drawer>
  )
}
