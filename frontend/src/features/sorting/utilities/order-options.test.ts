import { describe, expect, it } from 'vitest'

import { toSortOrder } from './order-options'

describe('toSortOrder', () => {
  it('maps the default option to no sort order', () => {
    expect(toSortOrder('default')).toBeNull()
  })

  it('passes other option values through as sort orders', () => {
    expect(toSortOrder('-rating')).toBe('-rating')
  })
})
