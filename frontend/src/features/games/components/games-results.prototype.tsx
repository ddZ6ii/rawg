// PROTOTYPE — throwaway (branch `prototype/widget-error-fallbacks`). Games grid error variants.
import { RefreshCcw, WifiOff, X } from 'lucide-react'

import {
  Button,
  ErrorIcon,
  getReason,
  isRetryable,
  protoAction,
  type ProtoState,
} from '@/shared'

import { GameGridSkeleton } from './game-grid'

const TITLE = 'Couldn’t load games'

/** Skeleton that doesn't pulse: reads as "nothing here", not "loading". */
function FrozenGrid({ length }: { length: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none opacity-40 grayscale [&_*]:animate-none!"
    >
      <GameGridSkeleton length={length} />
    </div>
  )
}

function Actions({
  error,
  hasQuery,
  size = 'default',
}: {
  error: unknown
  hasQuery: boolean
  size?: 'default' | 'sm'
}) {
  return (
    <>
      {isRetryable(error) && (
        <Button size={size} onClick={protoAction('games: try again')}>
          <RefreshCcw aria-hidden />
          Try again
        </Button>
      )}
      {hasQuery && (
        <Button
          size={size}
          variant="outline"
          onClick={protoAction('games: clear filters + search')}
        >
          <X aria-hidden />
          Clear filters
        </Button>
      )}
    </>
  )
}

/** A — Panel: centered dashed empty-state panel in the results area. */
function VariantA({ error, hasQuery }: { error: unknown; hasQuery: boolean }) {
  return (
    <div className="flex min-h-96 flex-col items-center justify-center gap-6 rounded-xl border border-dashed p-6 text-center md:p-12">
      <div className="bg-muted flex size-12 items-center justify-center rounded-lg">
        <ErrorIcon error={error} className="size-6" />
      </div>
      <div role="alert" className="grid max-w-sm gap-2">
        <h2 className="text-lg font-semibold">{TITLE}</h2>
        <p className="text-muted-foreground text-sm">{getReason(error)}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Actions error={error} hasQuery={hasQuery} />
      </div>
    </div>
  )
}

/** Offline: same panel, no action — the paused query resumes on reconnect. */
function OfflinePanel() {
  return (
    <div className="flex min-h-96 flex-col items-center justify-center gap-6 rounded-xl border border-dashed p-6 text-center md:p-12">
      <div className="bg-muted flex size-12 items-center justify-center rounded-lg">
        <WifiOff aria-hidden className="size-6" />
      </div>
      <div role="status" className="grid max-w-sm gap-2">
        <h2 className="text-lg font-semibold">You’re offline</h2>
        <p className="text-muted-foreground text-sm">
          Games will load automatically when you’re back online.
        </p>
      </div>
    </div>
  )
}

/** B — Banner: one inline alert row above a frozen grid. */
function VariantB({ error, hasQuery }: { error: unknown; hasQuery: boolean }) {
  return (
    <div className="grid gap-4">
      <div className="border-destructive/40 bg-destructive/5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-4 py-3">
        <ErrorIcon error={error} className="text-destructive size-5 shrink-0" />
        <p role="alert" className="min-w-0 flex-1 text-sm">
          <span className="font-medium">{TITLE}.</span>{' '}
          <span className="text-muted-foreground">{getReason(error)}</span>
        </p>
        <div className="flex gap-2">
          <Actions error={error} hasQuery={hasQuery} size="sm" />
        </div>
      </div>
      <FrozenGrid length={8} />
    </div>
  )
}

/** C — Ghost: the grid's shape stays, greyed, with a floating chip on top. */
function VariantC({ error, hasQuery }: { error: unknown; hasQuery: boolean }) {
  return (
    <div className="relative">
      <FrozenGrid length={12} />
      <div className="absolute inset-x-0 top-16 flex justify-center px-4">
        <div className="bg-background/95 flex flex-col items-center gap-3 rounded-2xl border px-6 py-5 text-center shadow-lg backdrop-blur sm:flex-row sm:text-left">
          <ErrorIcon error={error} className="text-muted-foreground size-8" />
          <div role="alert" className="grid gap-0.5">
            <p className="font-semibold">{TITLE}</p>
            <p className="text-muted-foreground text-sm">{getReason(error)}</p>
          </div>
          <div className="flex gap-2 sm:ml-4">
            <Actions error={error} hasQuery={hasQuery} size="sm" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function GamesResultsErrorPrototype({
  proto,
  hasQuery,
}: {
  proto: ProtoState
  hasQuery: boolean
}) {
  const props = { error: proto.error, hasQuery }
  if (proto.offline) return <OfflinePanel />
  if (proto.variant === 'B') return <VariantB {...props} />
  if (proto.variant === 'C') return <VariantC {...props} />
  return <VariantA {...props} />
}
