import { queryOptions } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Platform } from '@rawg/shared'

import { createPlatformsQueryOptions } from '@/features/platforms/services'
import { createPlatform, RenderWithProvider } from '@/tests/utilities'

import { PlatformPicker } from './platform-picker'

vi.mock('@/features/platforms/services', () => ({
  createPlatformsQueryOptions: vi.fn(),
}))

const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })
const sega = createPlatform({ id: 2, name: 'SEGA', slug: 'sega' })

function mockPlatforms(platforms: Platform[]) {
  vi.mocked(createPlatformsQueryOptions).mockReturnValue(
    queryOptions({
      queryKey: ['platforms', 'test'],
      queryFn: () => Promise.resolve(platforms),
    }) as unknown as ReturnType<typeof createPlatformsQueryOptions>,
  )
}

function renderPlatformPicker(selectedPlatform: Platform | null = null) {
  const onSelectPlatform = vi.fn()
  const view = render(
    <PlatformPicker
      selectedPlatform={selectedPlatform}
      onSelectPlatform={onSelectPlatform}
    />,
    { wrapper: RenderWithProvider },
  )
  return { ...view, onSelectPlatform }
}

describe('PlatformPicker', () => {
  it('lists "All platforms" first, then each platform', async () => {
    mockPlatforms([pc, sega])
    renderPlatformPicker()

    await screen.findByRole('button', { name: 'PC' })
    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['All platforms', 'PC', 'SEGA'])
  })

  it('marks "All platforms" as pressed when nothing is selected', async () => {
    mockPlatforms([pc])
    renderPlatformPicker(null)

    expect(
      await screen.findByRole('button', { name: 'All platforms' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('marks the selected platform as pressed', async () => {
    mockPlatforms([pc, sega])
    renderPlatformPicker(sega)

    expect(await screen.findByRole('button', { name: 'SEGA' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByRole('button', { name: 'All platforms' }),
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('calls onSelectPlatform with the platform, or null for all', async () => {
    const user = userEvent.setup()
    mockPlatforms([pc])
    const { onSelectPlatform } = renderPlatformPicker(pc)

    await user.click(await screen.findByRole('button', { name: 'PC' }))
    await user.click(screen.getByRole('button', { name: 'All platforms' }))

    expect(onSelectPlatform).toHaveBeenNthCalledWith(1, pc)
    expect(onSelectPlatform).toHaveBeenNthCalledWith(2, null)
  })
})
