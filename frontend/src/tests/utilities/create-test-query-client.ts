import { createQueryClient } from '@/query-client'

/** Production query defaults without retries, so failed requests fail fast. */
export function createTestQueryClient() {
  return createQueryClient({ retry: false })
}
