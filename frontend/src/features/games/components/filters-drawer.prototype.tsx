// PROTOTYPE — throwaway (branch `prototype/widget-error-fallbacks`). Mobile picker drawer error variants.
import { RefreshCcw } from 'lucide-react'

import {
  Button,
  ErrorIcon,
  getReason,
  isRetryable,
  protoAction,
  type ProtoState,
} from '@/shared'

function FrozenTiles() {
  return (
    <ul
      aria-hidden
      className="pointer-events-none grid grid-cols-2 gap-2 py-1.5 opacity-40 grayscale sm:grid-cols-3"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        // eslint-disable-next-line react-x/no-array-index-key -- static placeholders
        <li key={index} className="bg-input h-20 rounded-lg" />
      ))}
    </ul>
  )
}

/** A — one-liner, centered in the drawer body. */
function VariantA({ error, resource }: { error: unknown; resource: string }) {
  return (
    <p
      role="alert"
      className="text-muted-foreground flex items-center justify-center gap-2 py-8 text-sm"
    >
      <ErrorIcon error={error} className="size-4 shrink-0" />
      <span>
        Couldn’t load {resource}.{' '}
        {isRetryable(error) && (
          <button
            type="button"
            className="text-foreground font-medium underline underline-offset-4"
            onClick={protoAction(`${resource}: retry`)}
          >
            Retry
          </button>
        )}
      </span>
    </p>
  )
}

/** B — banner row above frozen tiles. */
function VariantB({ error, resource }: { error: unknown; resource: string }) {
  return (
    <div className="grid gap-3">
      <div className="border-destructive/40 bg-destructive/5 flex items-center gap-3 rounded-lg border px-3 py-2.5">
        <ErrorIcon error={error} className="text-destructive size-5 shrink-0" />
        <p role="alert" className="min-w-0 flex-1 text-sm">
          <span className="font-medium">Couldn’t load {resource}.</span>{' '}
          <span className="text-muted-foreground">{getReason(error)}</span>
        </p>
        {isRetryable(error) && (
          <Button size="sm" onClick={protoAction(`${resource}: retry`)}>
            Retry
          </Button>
        )}
      </div>
      <FrozenTiles />
    </div>
  )
}

/** C — frozen tiles with a centered chip. */
function VariantC({ error, resource }: { error: unknown; resource: string }) {
  return (
    <div className="relative">
      <FrozenTiles />
      <div className="bg-background/95 absolute inset-x-4 top-8 flex flex-col items-center gap-2 rounded-2xl border p-4 text-center shadow-lg">
        <ErrorIcon error={error} className="text-muted-foreground size-6" />
        <p role="alert" className="font-medium">
          Couldn’t load {resource}
          <span className="sr-only">. {getReason(error)}</span>
        </p>
        {isRetryable(error) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={protoAction(`${resource}: retry`)}
          >
            <RefreshCcw aria-hidden />
            Retry
          </Button>
        )}
      </div>
    </div>
  )
}

export function PickerDrawerErrorPrototype({
  proto,
  resource,
}: {
  proto: ProtoState
  resource: string
}) {
  const props = { error: proto.error, resource }
  if (proto.variant === 'B') return <VariantB {...props} />
  if (proto.variant === 'C') return <VariantC {...props} />
  return <VariantA {...props} />
}
