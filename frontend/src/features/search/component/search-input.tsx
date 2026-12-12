import { SearchIcon, XIcon } from 'lucide-react'
import { useId, useRef, useState } from 'react'

import {
  GAMES_SEARCH_TERM_MAX_LENGTH,
  GamesSearchTermSchema,
} from '@rawg/shared'

import { getCharCounter, normalizeSearch } from '@/features/search/utilities'
import {
  cn,
  Field,
  FieldError,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Spinner,
  useDebouncedCallback,
} from '@/shared'

// Wait after the last keystroke before emitting, so typing doesn't fire a
// request per character
const DEBOUNCE_DELAY_MS = 350

type SearchInputProps = {
  isPending?: boolean
  hideLabel?: boolean
  /** "Clear search" was pressed: a deliberate action, not a typed commit. */
  onClear: () => void
  /** A typed term, after the debounce; `null` once the text is erased. */
  onSearch: (value: string | null) => void
  /** The committed Search term (from the URL). */
  value: string | null
}

function SearchInput({
  isPending = false,
  hideLabel = false,
  onClear,
  onSearch,
  value,
}: SearchInputProps) {
  const counterId = useId()
  const errorId = useId()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  // The last term handed to `onSearch`: its echo must never overwrite the draft
  const [sent, setSent] = useState(value)
  const debouncedSearch = useDebouncedCallback((term: string | null) => {
    setSent(term)
    onSearch(term)
  }, DEBOUNCE_DELAY_MS)
  const [error, setError] = useState<string | null>(null)

  const [draft, setDraft] = useState<string>(value ?? '') // a fresh mount (layout switch) starts from the URL
  const [prevValue, setPrevValue] = useState(value)

  // Adjusted during render, not in an effect, so no frame shows a stale draft.
  // The echo of our last commit is skipped, so the URL catching up never
  // overwrites what the user is typing.
  if (value !== prevValue) {
    setPrevValue(value)
    if (value !== sent) {
      setDraft(value ?? '')
      setError(null) // a term from the URL is valid
    }
  }

  const counter = getCharCounter(draft)

  const handleChangeSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value
    setDraft(nextValue) // instant UI, untouched so the caret stays put
    const nextSearch = normalizeSearch(nextValue)

    const result = GamesSearchTermSchema.safeParse(nextSearch)
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid search')
      debouncedSearch.cancel() // never emit an invalid term
      return
    }

    setError(null)
    debouncedSearch(nextSearch || null)
  }

  const handleClear = () => {
    setDraft('')
    setError(null)
    debouncedSearch.cancel() // drop any pending typed term
    onClear()
    inputRef.current?.focus()
  }

  return (
    <Field className="gap-0.5" data-invalid={error !== null}>
      <FieldLabel
        htmlFor={inputId}
        className={cn(
          'text-muted-foreground text-xs whitespace-nowrap',
          hideLabel && 'sr-only',
        )}
      >
        Search
      </FieldLabel>

      <InputGroup className="h-10">
        <InputGroupAddon>
          {isPending ? <Spinner /> : <SearchIcon />}
        </InputGroupAddon>

        <InputGroupInput
          ref={inputRef}
          id={inputId}
          data-testid="search-input"
          type="search"
          enterKeyHint="search"
          placeholder="Search games..."
          className="min-w-0 [&::-webkit-search-cancel-button]:appearance-none"
          value={draft}
          aria-invalid={error !== null}
          aria-describedby={
            [error && errorId, counter.visible && counterId]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onChange={handleChangeSearch}
        />

        {draft.length > 0 && (
          <InputGroupAddon align="inline-end">
            {/* Live region mounts with the addon (first keystroke), before its
                text changes, so the first announcement isn't skipped. */}
            <span
              id={counterId}
              aria-live="polite"
              data-testid="search-char-counter"
              className="text-xs whitespace-nowrap tabular-nums"
            >
              {counter.visible && (
                <>
                  <span aria-hidden="true">
                    {`${String(counter.length)}/${String(GAMES_SEARCH_TERM_MAX_LENGTH)}`}
                  </span>
                  <span className="sr-only">
                    {`${String(counter.remaining)} ${counter.remaining === 1 ? 'character' : 'characters'} left`}
                  </span>
                </>
              )}
            </span>

            <InputGroupButton
              size="icon-xs"
              // Keep focus in the input: a press would blur it first (touch
              // Safari never focuses the button), closing the keyboard
              onMouseDown={(event) => {
                event.preventDefault()
              }}
              onClick={handleClear}
            >
              <XIcon />
              <span className="sr-only">Clear search</span>
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      {error && (
        <FieldError id={errorId} className="mt-1 text-xs">
          {error}
        </FieldError>
      )}
    </Field>
  )
}

export { DEBOUNCE_DELAY_MS, SearchInput }
