import { describe, expect, it } from 'vitest'

import { getPlatformIcon } from './platform-icons'

describe('getPlatformIcon', () => {
  it('returns an icon for a known parent platform slug', () => {
    expect(getPlatformIcon('pc')).toBeTypeOf('function')
  })

  it('returns undefined for a slug without an icon', () => {
    expect(getPlatformIcon('3do')).toBeUndefined()
  })
})
