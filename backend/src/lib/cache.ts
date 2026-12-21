import { LRUCache } from 'lru-cache'

const cache = new LRUCache<string, object>({
  max: 500,
  ttl: 1000 * 60 * 10, // 10 minutes
})

/**
 * Cache key for an upstream path and its parsed params. Keys are sorted, so
 * the same params in any order give the same key.
 */
function toCacheKey(path: string, params: Record<string, unknown>) {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => [k, params[k]])
  return `${path}?${JSON.stringify(sorted)}`
}

export { cache, toCacheKey }
