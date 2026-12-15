/* eslint-disable react-refresh/only-export-components -- throwaway prototype kit mixes helpers and components */
// PROTOTYPE — throwaway. Lives on branch `prototype/widget-error-fallbacks`, never merged.
// Question: what should the 4 widget error fallbacks (games grid, desktop platform
// select, genres sidebar, mobile filter drawers) look like, per error kind?
// Three variants (A Panel, B Banner, C Ghost) switchable via the URL hash
// `#proto=<variant>:<kind>[:offline]` (hash, not search params: the `/` route
// redirects unknown search keys away).
import { AxiosError, type AxiosResponse } from 'axios'
import {
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ServerCrash,
  TriangleAlert,
  WifiOff,
} from 'lucide-react'
import { useEffect, useSyncExternalStore } from 'react'
import * as z from 'zod/mini'

import { cn } from '@/shared/lib'
import { HttpError, ValidationError } from '@/shared/services'

const PROTO_VARIANTS = ['A', 'B', 'C'] as const
type ProtoVariant = (typeof PROTO_VARIANTS)[number]

const VARIANT_NAMES: Record<ProtoVariant, string> = {
  A: 'Panel',
  B: 'Banner',
  C: 'Ghost',
}

/** Scenarios the switcher cycles through (validation is a `server` kind). */
const PROTO_SCENARIOS = [
  'network',
  'server',
  'validation',
  'client',
  'unknown',
] as const
type ProtoScenario = (typeof PROTO_SCENARIOS)[number]

type ErrorKind = 'network' | 'server' | 'client' | 'unknown'

type ProtoState = {
  variant: ProtoVariant
  scenario: ProtoScenario
  offline: boolean
  error: unknown
}

function createHttpError(status?: number) {
  const response =
    status === undefined ? undefined : ({ status } as AxiosResponse)
  return new HttpError(
    new AxiosError('Request failed', 'ERR_X', undefined, undefined, response),
  )
}

function createValidationError() {
  const result = z.safeParse(z.object({ id: z.number() }), {})
  if (result.success) throw new Error('unreachable')
  return new ValidationError(result.error)
}

const ERRORS: Record<ProtoScenario, unknown> = {
  network: createHttpError(undefined),
  server: createHttpError(503),
  validation: createValidationError(),
  client: createHttpError(400),
  unknown: new Error('boom'),
}

function parseHash(hash: string): ProtoState | null {
  const match = /proto=([^&]*)/.exec(hash)
  if (!match?.[1]) return null
  const [rawVariant, rawScenario, flag] = match[1].split(':')
  const variant = PROTO_VARIANTS.find((v) => v === rawVariant) ?? 'A'
  const scenario = PROTO_SCENARIOS.find((s) => s === rawScenario) ?? 'server'
  return {
    variant,
    scenario,
    offline: flag === 'offline',
    error: ERRORS[scenario],
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => {
    window.removeEventListener('hashchange', onChange)
  }
}

let cachedHash = ''
let cachedState: ProtoState | null = null
function getSnapshot() {
  if (window.location.hash !== cachedHash) {
    cachedHash = window.location.hash
    cachedState = parseHash(cachedHash)
  }
  return cachedState
}

/** Prototype state from the hash, or `null` when the prototype is off (or in prod). */
function useProto(): ProtoState | null {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => null)
  return import.meta.env.DEV ? state : null
}

function writeHash(
  state: Pick<ProtoState, 'variant' | 'scenario' | 'offline'>,
) {
  window.location.hash = `proto=${state.variant}:${state.scenario}${state.offline ? ':offline' : ''}`
}

function getErrorKind(error: unknown): ErrorKind {
  if (error instanceof ValidationError) return 'server'
  if (error instanceof HttpError) {
    if (error.status === undefined) return 'network'
    if (error.status >= 500) return 'server'
    return 'client'
  }
  return 'unknown'
}

function isRetryable(error: unknown) {
  if (error instanceof ValidationError) return false
  const kind = getErrorKind(error)
  return kind === 'network' || kind === 'server'
}

/** Reason line shown under the title. */
function getReason(error: unknown) {
  if (error instanceof ValidationError)
    return 'We got an unexpected response. Please try again later.'
  switch (getErrorKind(error)) {
    case 'network':
      return 'Can’t reach the server. Check your connection.'
    case 'server':
      return 'The server is having issues. Please try again shortly.'
    case 'client':
      return 'Something went wrong with that request.'
    case 'unknown':
      return 'An unexpected error occurred.'
  }
}

const ICONS: Record<ErrorKind, typeof WifiOff> = {
  network: WifiOff,
  server: ServerCrash,
  client: TriangleAlert,
  unknown: CircleHelp,
}

function ErrorIcon({
  error,
  className,
}: {
  error: unknown
  className?: string
}) {
  const Icon = ICONS[getErrorKind(error)]
  return <Icon aria-hidden className={className} />
}

function protoAction(name: string) {
  return () => {
    console.log(`[prototype] ${name}`)
  }
}

/** Global offline banner (proposal): one strip covering every widget. */
function OfflineBanner() {
  return (
    <div
      role="status"
      className="bg-muted text-foreground sticky top-(--header-h) z-10 flex items-center justify-center gap-2 border-b px-4 py-2 text-sm"
    >
      <WifiOff aria-hidden className="size-4 shrink-0" />
      <span>You’re offline. Games will load when you’re back online.</span>
    </div>
  )
}

function cycle<T>(list: readonly T[], current: T, step: 1 | -1): T {
  const index = list.indexOf(current)
  return list[(index + step + list.length) % list.length] as T
}

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

const pill =
  'rounded-full px-2 py-1 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white'

/** Floating dev-only bar: ←/→ variant, scenario select, offline toggle. */
function PrototypeSwitcher() {
  const state = useProto()

  useEffect(() => {
    if (!state) return
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return
      if (event.key === 'ArrowLeft')
        writeHash({
          ...state,
          variant: cycle(PROTO_VARIANTS, state.variant, -1),
        })
      if (event.key === 'ArrowRight')
        writeHash({
          ...state,
          variant: cycle(PROTO_VARIANTS, state.variant, 1),
        })
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [state])

  if (!import.meta.env.DEV) return null

  if (!state) {
    return (
      <button
        type="button"
        className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-fuchsia-700 px-4 py-2 text-sm font-medium text-white shadow-lg"
        onClick={() => {
          writeHash({ variant: 'A', scenario: 'server', offline: false })
        }}
      >
        Prototype: error fallbacks
      </button>
    )
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-fuchsia-700 px-2 py-1 text-sm text-white shadow-lg">
      <button
        type="button"
        aria-label="Previous variant"
        className={pill}
        onClick={() => {
          writeHash({
            ...state,
            variant: cycle(PROTO_VARIANTS, state.variant, -1),
          })
        }}
      >
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-28 text-center font-medium tabular-nums">
        {state.variant} ({VARIANT_NAMES[state.variant]})
      </span>
      <button
        type="button"
        aria-label="Next variant"
        className={pill}
        onClick={() => {
          writeHash({
            ...state,
            variant: cycle(PROTO_VARIANTS, state.variant, 1),
          })
        }}
      >
        <ChevronRight className="size-4" />
      </button>

      <span aria-hidden className="mx-1 h-4 w-px bg-white/40" />

      <select
        aria-label="Error scenario"
        value={state.scenario}
        className={cn(pill, 'bg-transparent')}
        onChange={(event) => {
          writeHash({ ...state, scenario: event.target.value as ProtoScenario })
        }}
      >
        {PROTO_SCENARIOS.map((scenario) => (
          <option key={scenario} value={scenario} className="text-black">
            {scenario}
          </option>
        ))}
      </select>

      <label className={cn(pill, 'flex items-center gap-1')}>
        <input
          type="checkbox"
          checked={state.offline}
          onChange={(event) => {
            writeHash({ ...state, offline: event.target.checked })
          }}
        />
        offline
      </label>

      <button
        type="button"
        className={pill}
        onClick={() => {
          history.replaceState(
            null,
            '',
            window.location.pathname + window.location.search,
          )
          window.dispatchEvent(new HashChangeEvent('hashchange'))
        }}
      >
        exit
      </button>
    </div>
  )
}

export type { ErrorKind, ProtoScenario, ProtoState, ProtoVariant }
export {
  ErrorIcon,
  getErrorKind,
  getReason,
  isRetryable,
  OfflineBanner,
  PROTO_SCENARIOS,
  PROTO_VARIANTS,
  protoAction,
  PrototypeSwitcher,
  useProto,
}
