// PROTOTYPE — throwaway (branch `prototype/widget-error-fallbacks`). Genres sidebar error variants.
import { RefreshCcw } from 'lucide-react'

import {
  Button,
  ErrorIcon,
  getReason,
  isRetryable,
  protoAction,
  type ProtoState,
} from '@/shared'

import { GenreListSkeleton } from './genre-list'

const TITLE = 'Couldn’t load genres'

/** A — one-liner: only reachable on a render bug (static data covers fetch failures). */
function VariantA({ error }: { error: unknown }) {
  return (
    <p
      role="alert"
      className="text-muted-foreground mt-2 flex items-center gap-2 pl-2 text-sm"
    >
      <ErrorIcon error={error} className="size-4 shrink-0" />
      <span>
        Couldn’t load genres.{' '}
        {isRetryable(error) && (
          <button
            type="button"
            className="text-foreground font-medium underline underline-offset-4"
            onClick={protoAction('genres: retry')}
          >
            Retry
          </button>
        )}
      </span>
    </p>
  )
}

/** B — compact inline alert row, text-link action. */
function VariantB({ error }: { error: unknown }) {
  return (
    <div className="border-destructive/40 bg-destructive/5 mt-2 ml-2 flex items-start gap-2 rounded-md border px-3 py-2 text-sm">
      <ErrorIcon
        error={error}
        className="text-destructive mt-0.5 size-4 shrink-0"
      />
      <p role="alert">
        {TITLE}.<span className="sr-only"> {getReason(error)}</span>{' '}
        {isRetryable(error) && (
          <button
            type="button"
            className="font-medium underline underline-offset-4"
            onClick={protoAction('genres: retry')}
          >
            Retry
          </button>
        )}
      </p>
    </div>
  )
}

/** C — frozen list skeleton with a sticky chip on top. */
function VariantC({ error }: { error: unknown }) {
  return (
    <div className="relative mt-1">
      <div
        aria-hidden
        className="pointer-events-none opacity-40 grayscale [&_*]:animate-none!"
      >
        <GenreListSkeleton length={8} />
      </div>
      <div className="bg-background/95 absolute inset-x-2 top-6 flex flex-col items-center gap-2 rounded-xl border p-3 text-center shadow-lg">
        <ErrorIcon error={error} className="text-muted-foreground size-5" />
        <p role="alert" className="text-sm font-medium">
          {TITLE}
          <span className="sr-only">. {getReason(error)}</span>
        </p>
        {isRetryable(error) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={protoAction('genres: retry')}
          >
            <RefreshCcw aria-hidden />
            Retry
          </Button>
        )}
      </div>
    </div>
  )
}

export function GenreListErrorPrototype({ proto }: { proto: ProtoState }) {
  if (proto.variant === 'B') return <VariantB error={proto.error} />
  if (proto.variant === 'C') return <VariantC error={proto.error} />
  return <VariantA error={proto.error} />
}
