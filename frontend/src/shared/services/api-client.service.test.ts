import { describe, expect, it } from 'vitest'

import { apiClient } from './api-client.service'

describe('apiClient', () => {
  it('times out a request after 15 seconds', () => {
    expect(apiClient.defaults.timeout).toBe(15_000)
  })
})
