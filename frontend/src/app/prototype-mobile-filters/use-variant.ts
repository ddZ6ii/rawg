// PROTOTYPE (throwaway): variant state synced to ?variant=. Lives on branch
// prototype/mobile-filters only; never merge.
import { useEffect, useState } from 'react'

export const VARIANTS = {
  A: 'One filters sheet (left)',
  B: 'Genre pill → bottom sheet',
  C: 'Inline chips, no overlay',
  D: 'Genres menu + inline filters',
  E: 'Search · Order by · Filters row',
  F: 'Always-on search, grows on focus',
} as const

export type VariantKey = keyof typeof VARIANTS
const KEYS = Object.keys(VARIANTS) as VariantKey[]

function readVariant(): VariantKey {
  const v = new URLSearchParams(window.location.search).get('variant')
  return KEYS.includes(v as VariantKey) ? (v as VariantKey) : 'A'
}

export function useVariant() {
  const [variant, setVariant] = useState<VariantKey>(readVariant)

  const go = (step: number) => {
    const next =
      KEYS[(KEYS.indexOf(variant) + step + KEYS.length) % KEYS.length] ?? 'A'
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState(null, '', url)
    setVariant(next)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target
      if (
        t instanceof Element &&
        t.closest('input, textarea, [contenteditable], [role="dialog"]')
      )
        return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  })

  return { variant, go }
}
