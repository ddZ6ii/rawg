// PROTOTYPE (throwaway): floating variant switcher. Lives on branch
// prototype/mobile-filters only; never merge.
import { type useVariant, VARIANTS } from './use-variant'

export function PrototypeSwitcher({
  variant,
  go,
}: ReturnType<typeof useVariant>) {
  if (!import.meta.env.DEV) return null
  return (
    <div className="fixed bottom-24 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-fuchsia-600 px-2 py-1 text-xs font-medium text-white shadow-lg [body:has([role=dialog])_&]:hidden">
      <button
        type="button"
        className="px-2 py-1"
        onClick={() => {
          go(-1)
        }}
      >
        ←
      </button>
      <span className="whitespace-nowrap">
        {variant} · {VARIANTS[variant]}
      </span>
      <button
        type="button"
        className="px-2 py-1"
        onClick={() => {
          go(1)
        }}
      >
        →
      </button>
    </div>
  )
}
