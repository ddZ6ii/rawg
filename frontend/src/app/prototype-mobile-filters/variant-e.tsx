// PROTOTYPE (throwaway): variant E. One toolbar row of icon buttons:
// collapsible search, order-by dropdown, filters drawer with nested
// snap-point drawers for platform and genre.
// Lives on branch prototype/mobile-filters only; never merge.
import { useSuspenseQuery } from '@tanstack/react-query'
import {
  ArrowUpDown,
  Check,
  ChevronRight,
  Gamepad2,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Suspense, useRef, useState } from 'react'
import { Drawer as DrawerPrimitive } from 'vaul'

import {
  GAMES_SEARCH_MAX_LENGTH,
  type GamesSortOrders,
  type Genre,
  type Platform,
} from '@rawg/shared'

import { useGenres } from './use-genres'
import { Shell, type Q } from './variants'
import { ICON_MAP } from '@/features/games/components/platform-icons'
import { createPlatformsQueryOptions } from '@/features/platforms/services'
import { normalizeSearch } from '@/features/search/utilities'
import {
  Badge,
  Button,
  cn,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  getCroppedImage,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Spinner,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useDebouncedCallback,
  useIsMobile,
} from '@/shared'

/** Tooltip on the focusable element itself, so it shows on hover AND focus. */
function Tip({
  label,
  disabled = false,
  children,
}: {
  label: string
  disabled?: boolean
  children: React.ReactElement
}) {
  return (
    <Tooltip delayDuration={300} {...(disabled && { open: false })}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}

/* ------------------------------ search ------------------------------ */
function CollapsibleSearch({
  isPending,
  onSearch,
  expanded,
  setExpanded,
}: {
  isPending: boolean
  onSearch: (v: string | null) => void
  expanded: boolean
  setExpanded: (v: boolean) => void
}) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const debounced = useDebouncedCallback(onSearch, 350)
  const hasText = value.trim() !== ''

  const toggle = () => {
    if (expanded) {
      setExpanded(false)
    } else {
      setExpanded(true)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }

  const label = expanded
    ? 'Collapse search'
    : hasText
      ? `Search: ${value.trim()}`
      : 'Search games'

  return (
    // Animate the wrapper's flex-grow: collapsed it is exactly the button.
    <div
      className={cn(
        'min-w-9 basis-9 transition-[flex-grow] duration-300 ease-out motion-reduce:transition-none',
        expanded ? 'grow' : 'grow-0',
      )}
    >
      <InputGroup
        className={cn(
          'overflow-hidden',
          hasText && !expanded && 'border-primary',
        )}
      >
        <InputGroupAddon className="ml-0 pl-px has-[>button]:ml-0">
          <Tip label={label} disabled={expanded}>
            <InputGroupButton
              ref={toggleRef}
              size="icon-sm"
              aria-label={label}
              aria-expanded={expanded}
              aria-controls="proto-search-input"
              onClick={toggle}
              className={cn(
                'relative',
                hasText && 'text-primary hover:text-primary',
              )}
            >
              {isPending ? <Spinner /> : <Search />}
              {hasText && !expanded && (
                <span className="bg-primary absolute top-1 right-1 size-1.5 rounded-full" />
              )}
            </InputGroupButton>
          </Tip>
        </InputGroupAddon>

        <InputGroupInput
          ref={inputRef}
          id="proto-search-input"
          type="search"
          aria-label="Search games"
          placeholder="Search games…"
          maxLength={GAMES_SEARCH_MAX_LENGTH}
          tabIndex={expanded ? 0 : -1}
          aria-hidden={!expanded}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            debounced(normalizeSearch(e.target.value) || null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setExpanded(false)
              toggleRef.current?.focus()
            }
          }}
          onBlur={(e) => {
            // Clicking the toggle is handled by the toggle itself
            if (e.relatedTarget === toggleRef.current) return
            if (value.trim() === '') setExpanded(false)
          }}
          className={cn(
            'min-w-0 pl-0 transition-opacity duration-300 motion-reduce:transition-none [&::-webkit-search-cancel-button]:appearance-none',
            !expanded && 'opacity-0',
          )}
        />

        {hasText && expanded && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => {
                setValue('')
                debounced.cancel()
                onSearch(null)
                inputRef.current?.focus()
              }}
            >
              <X />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  )
}

/* ---------------- labelled button that shrinks to an icon ---------------- */
function CollapsibleLabel({
  show,
  children,
}: {
  show: boolean
  children: React.ReactNode
}) {
  return (
    <span
      aria-hidden={!show}
      className={cn(
        'overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-out motion-reduce:transition-none',
        show ? 'ml-1.5 max-w-24 opacity-100' : 'ml-0 max-w-0 opacity-0',
      )}
    >
      {children}
    </span>
  )
}

/* ------------------------------ order by ---------------------------- */
const ORDER_OPTIONS = [
  { value: 'default', label: 'Relevance' },
  { value: '-added', label: 'Date added' },
  { value: '-metacritic', label: 'Popularity' },
  { value: 'name', label: 'Name' },
  { value: '-rating', label: 'Average rating' },
  { value: '-released', label: 'Release date' },
] as const

function OrderByMenu({
  ordering,
  onChange,
  showLabel,
}: {
  ordering: GamesSortOrders | null
  onChange: (o: GamesSortOrders | null) => void
  showLabel: boolean
}) {
  const current = ORDER_OPTIONS.find((o) => o.value === ordering)
  const label = `Order by: ${current?.label ?? 'Relevance'}`
  return (
    <DropdownMenu>
      <Tip label={label} disabled={showLabel}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            aria-label={label}
            className={cn(
              'gap-0 px-2.5',
              ordering && 'text-primary border-primary hover:text-primary',
            )}
          >
            <ArrowUpDown />
            <CollapsibleLabel show={showLabel}>Order by</CollapsibleLabel>
          </Button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Order by</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={ordering ?? 'default'}
          onValueChange={(v) => {
            onChange(v === 'default' ? null : (v as GamesSortOrders))
          }}
        >
          {ORDER_OPTIONS.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ------------------------- nested snap drawers ---------------------- */
const SNAP_POINTS = [0.55, 1] as const

function SnapDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  title: string
  description: string
  children: React.ReactNode
}) {
  const [snap, setSnap] = useState<number | string | null>(SNAP_POINTS[0])
  return (
    <DrawerPrimitive.NestedRoot
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) setSnap(SNAP_POINTS[0])
      }}
      snapPoints={[...SNAP_POINTS]}
      activeSnapPoint={snap}
      setActiveSnapPoint={setSnap}
    >
      <DrawerContent className="h-[96dvh] data-[vaul-drawer-direction=bottom]:max-h-[96dvh]">
        <DrawerHeader className="text-left">
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription className="sr-only">
            {description}
          </DrawerDescription>
        </DrawerHeader>
        <div
          className={cn(
            'flex-1 px-4 pb-8',
            snap === 1 ? 'overflow-y-auto' : 'overflow-hidden',
          )}
        >
          {children}
        </div>
      </DrawerContent>
    </DrawerPrimitive.NestedRoot>
  )
}

function PlatformOptions({
  selected,
  onSelect,
}: {
  selected: Platform | null
  onSelect: (p: Platform | null) => void
}) {
  const { data: platforms } = useSuspenseQuery(
    createPlatformsQueryOptions({ options: { ordering: 'name' } }),
  )
  const rows: { key: string; platform: Platform | null; name: string }[] = [
    { key: 'all', platform: null, name: 'All platforms' },
    ...platforms.map((p) => ({ key: String(p.id), platform: p, name: p.name })),
  ]
  return (
    <ul className="space-y-1">
      {rows.map(({ key, platform, name }) => {
        const Icon = platform ? (ICON_MAP[platform.slug] ?? Gamepad2) : null
        const isSel = (selected?.id ?? null) === (platform?.id ?? null)
        return (
          <li key={key}>
            <button
              type="button"
              aria-pressed={isSel}
              onClick={() => {
                onSelect(platform)
              }}
              className={cn(
                'hover:bg-accent flex w-full items-center gap-3 rounded-lg p-2 text-left',
                isSel && 'bg-accent',
              )}
            >
              <span className="bg-muted grid size-10 shrink-0 place-content-center rounded-md">
                {Icon ? (
                  <Icon className="size-5" aria-hidden />
                ) : (
                  <span className="text-muted-foreground text-xs">All</span>
                )}
              </span>
              <span className="flex-1">{name}</span>
              {isSel && <Check className="text-primary size-4" />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function GenreOptions({
  selected,
  onSelect,
}: {
  selected: Genre | null
  onSelect: (g: Genre) => void
}) {
  const genres = useGenres()
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {genres.map((g) => (
        <button
          key={g.id}
          type="button"
          aria-pressed={selected?.id === g.id}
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
          {selected?.id === g.id && (
            <Check className="bg-primary text-primary-foreground absolute top-2 right-2 size-5 rounded-full p-0.5" />
          )}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------ filters ----------------------------- */
function FilterRow({
  label,
  value,
  onClick,
}: {
  label: string
  value: string | null
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hover:bg-accent flex w-full items-center justify-between rounded-lg border p-4 text-left"
    >
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        <span
          className={cn(
            'text-sm',
            value ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          {value ?? 'Any'}
        </span>
      </span>
      <ChevronRight className="text-muted-foreground size-5" />
    </button>
  )
}

function FiltersDrawer({ q, showLabel }: { q: Q; showLabel: boolean }) {
  const { gameQuery } = q
  const [open, setOpen] = useState(false)
  const [sub, setSub] = useState<'platform' | 'genre' | null>(null)
  const count = [gameQuery.genre, gameQuery.platform].filter(Boolean).length
  const label = count ? `Filters, ${String(count)} active` : 'Filters'

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <Tip label={label} disabled={showLabel}>
        <DrawerTrigger asChild>
          <Button
            variant="outline"
            aria-label={label}
            className={cn(
              'relative gap-0 px-2.5',
              count > 0 && 'border-primary',
            )}
          >
            <SlidersHorizontal />
            <CollapsibleLabel show={showLabel}>Filters</CollapsibleLabel>
            {count > 0 && (
              <Badge
                aria-hidden
                className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full px-1 text-[10px] tabular-nums"
              >
                {count}
              </Badge>
            )}
          </Button>
        </DrawerTrigger>
      </Tip>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>Filter By</DrawerTitle>
          <DrawerDescription className="sr-only">
            Filter games by platform or genre
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-2 px-4">
          <FilterRow
            label="Platform"
            value={gameQuery.platform?.name ?? null}
            onClick={() => {
              setSub('platform')
            }}
          />
          <FilterRow
            label="Genre"
            value={gameQuery.genre?.name ?? null}
            onClick={() => {
              setSub('genre')
            }}
          />
        </div>

        <DrawerFooter className="flex-row pb-8">
          {/* Clears genre + platform only: search has its own clear button
              and order-by always has exactly one value. */}
          <Button
            variant="outline"
            className="flex-1"
            disabled={count === 0}
            onClick={() => {
              q.selectPlatform(null)
              // PROTOTYPE: selectGenre toggles; real code needs clearFilters()
              if (gameQuery.genre) q.selectGenre(gameQuery.genre)
            }}
          >
            Clear filters
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              setOpen(false)
            }}
          >
            Done
          </Button>
        </DrawerFooter>

        <SnapDrawer
          open={sub === 'platform'}
          onOpenChange={(o) => {
            if (!o) setSub(null)
          }}
          title="Platform"
          description="Filter games by platform"
        >
          <Suspense
            fallback={
              <div className="grid place-content-center py-8">
                <Spinner />
              </div>
            }
          >
            <PlatformOptions
              selected={gameQuery.platform}
              onSelect={(p) => {
                q.selectPlatform(p)
                setSub(null)
              }}
            />
          </Suspense>
        </SnapDrawer>

        <SnapDrawer
          open={sub === 'genre'}
          onOpenChange={(o) => {
            if (!o) setSub(null)
          }}
          title="Genre"
          description="Filter games by genre"
        >
          <GenreOptions
            selected={gameQuery.genre}
            onSelect={(g) => {
              q.selectGenre(g)
              setSub(null)
            }}
          />
        </SnapDrawer>
      </DrawerContent>
    </Drawer>
  )
}

/* ------------------------------ variant ----------------------------- */
export function VariantE({ q }: { q: Q }) {
  const [searchOpen, setSearchOpen] = useState(false)
  return (
    <Shell
      q={q}
      toolbar={
        <div className="flex items-center gap-2">
          <CollapsibleSearch
            isPending={q.isPending}
            onSearch={q.setSearch}
            expanded={searchOpen}
            setExpanded={setSearchOpen}
          />
          <div className="ml-auto flex shrink-0 gap-2">
            <OrderByMenu
              ordering={q.gameQuery.ordering}
              onChange={q.selectSortOrder}
              showLabel={!searchOpen}
            />
            <FiltersDrawer q={q} showLabel={!searchOpen} />
          </div>
        </div>
      }
    />
  )
}

/* ------------------------------------------------------------------ */
/* F: search always visible. Focusing it collapses the Order by and   */
/*    Filters labels to icons so the field grows; blur restores them. */
/* ------------------------------------------------------------------ */
function FocusSearch({
  isPending,
  onSearch,
  onFocusChange,
}: {
  isPending: boolean
  onSearch: (v: string | null) => void
  onFocusChange: (focused: boolean) => void
}) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const debounced = useDebouncedCallback(onSearch, 350)

  return (
    <div
      className="min-w-0 flex-1"
      onFocus={() => {
        onFocusChange(true)
      }}
      onBlur={(e) => {
        // Moving focus between the input and its clear button keeps it open
        if (e.currentTarget.contains(e.relatedTarget)) return
        onFocusChange(false)
      }}
    >
      <InputGroup>
        <InputGroupAddon>
          {isPending ? <Spinner /> : <Search />}
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          type="search"
          aria-label="Search games"
          placeholder="Search games…"
          maxLength={GAMES_SEARCH_MAX_LENGTH}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            debounced(normalizeSearch(e.target.value) || null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') inputRef.current?.blur()
          }}
          className="min-w-0 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value !== '' && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => {
                setValue('')
                debounced.cancel()
                onSearch(null)
                inputRef.current?.focus()
              }}
            >
              <X />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  )
}

export function VariantF({ q }: { q: Q }) {
  const [searchFocused, setSearchFocused] = useState(false)
  // Below 360px there is no room for labels: icons (with tooltips) only
  const isNarrow = useIsMobile(360)
  // Tablets (768px+) have room: labels stay even while search is focused
  const isTablet = !useIsMobile(768)
  const showLabel = !isNarrow && (isTablet || !searchFocused)
  return (
    <Shell
      q={q}
      toolbar={
        <div className="flex items-center gap-2">
          <FocusSearch
            isPending={q.isPending}
            onSearch={q.setSearch}
            onFocusChange={setSearchFocused}
          />
          <div className="flex shrink-0 gap-2">
            <OrderByMenu
              ordering={q.gameQuery.ordering}
              onChange={q.selectSortOrder}
              showLabel={showLabel}
            />
            <FiltersDrawer q={q} showLabel={showLabel} />
          </div>
        </div>
      }
    />
  )
}
