// PROTOTYPE — throwaway (branch `prototype/widget-error-fallbacks`). Desktop platform select error variants.
import { RefreshCcw, TriangleAlert } from 'lucide-react'
import { useId } from 'react'

import {
  Button,
  ErrorIcon,
  Field,
  FieldLabel,
  getReason,
  isRetryable,
  protoAction,
  type ProtoState,
  WithTooltip,
} from '@/shared'

const TITLE = 'Couldn’t load platforms'

// Same footprint as SelectPlatform's trigger, so the toolbar doesn't move
const TRIGGER =
  'flex h-10 min-w-48 items-center gap-2 rounded-md border px-3 text-sm'

/** A — select-shaped disabled trigger + retry icon button. */
function VariantA({ error }: { error: unknown }) {
  const id = useId()
  return (
    <Field className="w-fit gap-0.5">
      <FieldLabel
        htmlFor={id}
        className="text-muted-foreground text-xs whitespace-nowrap"
      >
        Platform
      </FieldLabel>
      <div className="flex items-center gap-1">
        <WithTooltip tooltip={`${TITLE}. ${getReason(error)}`}>
          <button
            id={id}
            type="button"
            aria-disabled
            aria-describedby={`${id}-reason`}
            className={`${TRIGGER} text-muted-foreground bg-muted/40 cursor-not-allowed border-dashed`}
          >
            <ErrorIcon error={error} className="size-4 shrink-0" />
            Unavailable
          </button>
        </WithTooltip>
        <span id={`${id}-reason`} role="alert" className="sr-only">
          {TITLE}. {getReason(error)}
        </span>
        {isRetryable(error) && (
          <WithTooltip tooltip="Retry loading platforms">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Retry loading platforms"
              className="size-10"
              onClick={protoAction('platforms: retry')}
            >
              <RefreshCcw aria-hidden />
            </Button>
          </WithTooltip>
        )}
      </div>
    </Field>
  )
}

/** B — one-line inline alert in the select's slot, label dropped. */
function VariantB({ error }: { error: unknown }) {
  return (
    <div className="border-destructive/40 bg-destructive/5 flex h-10 items-center gap-2 self-end rounded-md border px-3 text-sm">
      <ErrorIcon error={error} className="text-destructive size-4 shrink-0" />
      <span role="alert">
        Platforms unavailable
        <span className="sr-only">. {getReason(error)}</span>
      </span>
      {isRetryable(error) && (
        <button
          type="button"
          className="font-medium underline underline-offset-4"
          onClick={protoAction('platforms: retry')}
        >
          Retry
        </button>
      )}
    </div>
  )
}

/** C — ghost trigger with a warning chip; click the chip to retry. */
function VariantC({ error }: { error: unknown }) {
  const retryable = isRetryable(error)
  return (
    <Field className="w-fit gap-0.5">
      <span className="text-muted-foreground text-xs">Platform</span>
      <div className={`${TRIGGER} relative justify-between opacity-60`}>
        <span className="bg-input h-3 w-24 rounded" aria-hidden />
        <WithTooltip tooltip={getReason(error)}>
          <button
            type="button"
            disabled={!retryable}
            aria-label={retryable ? `${TITLE}. Retry` : TITLE}
            className="bg-background flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs opacity-100"
            onClick={protoAction('platforms: retry')}
          >
            <TriangleAlert aria-hidden className="text-destructive size-3" />
            {retryable ? 'Retry' : 'Error'}
          </button>
        </WithTooltip>
      </div>
      <span role="alert" className="sr-only">
        {TITLE}. {getReason(error)}
      </span>
    </Field>
  )
}

export function SelectPlatformErrorPrototype({ proto }: { proto: ProtoState }) {
  if (proto.variant === 'B') return <VariantB error={proto.error} />
  if (proto.variant === 'C') return <VariantC error={proto.error} />
  return <VariantA error={proto.error} />
}
