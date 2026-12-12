const ONE_DAY_MS = 1000 * 60 * 60 * 24

/**
 * Seed a query with a bundled snapshot: render it at once, refetch once
 * (treated as stale), then keep the result fresh for 24h (overrides the global Infinity).
 */
export function withStaticSnapshot<T>(initialData: T | undefined) {
  return initialData === undefined
    ? undefined
    : {
        initialData,
        initialDataUpdatedAt: 0,
        staleTime: ONE_DAY_MS,
      }
}
