import { queryOptions } from '@tanstack/react-query'
import {
  render,
  screen,
  waitForElementToBeRemoved,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Suspense } from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { Platform } from '@rawg/shared'

import { createPlatformsQueryOptions } from '@/features/platforms/services'
import { createPlatform, RenderWithProvider } from '@/tests/utilities'

import { SelectPlatform } from './select-platform'

vi.mock('@/features/platforms/services', () => ({
  createPlatformsQueryOptions: vi.fn(),
}))

const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })
const playstation = createPlatform({
  id: 2,
  name: 'PlayStation',
  slug: 'playstation',
})

function mockPlatforms(platforms: Platform[]) {
  vi.mocked(createPlatformsQueryOptions).mockReturnValue(
    queryOptions({
      queryKey: ['platforms', 'test'],
      queryFn: () => Promise.resolve(platforms),
    }) as unknown as ReturnType<typeof createPlatformsQueryOptions>,
  )
}

function renderSelectPlatform(selectedPlatform: Platform | null = null) {
  const onSelectPlatform = vi.fn()
  const view = render(
    <Suspense fallback={<p>loading</p>}>
      <SelectPlatform
        selectedPlatform={selectedPlatform}
        onSelectPlatform={onSelectPlatform}
      />
    </Suspense>,
    { wrapper: RenderWithProvider },
  )
  return { ...view, onSelectPlatform }
}

describe('SelectPlatform', () => {
  it('shows "All Platforms" by default when nothing is selected', async () => {
    mockPlatforms([pc, playstation])
    renderSelectPlatform(null)

    expect(await screen.findByText('All Platforms')).toBeInTheDocument()
  })

  it('shows the selected platform name', async () => {
    mockPlatforms([pc, playstation])
    renderSelectPlatform(pc)

    expect(await screen.findByText('PC')).toBeInTheDocument()
  })

  it('calls onSelectPlatform with the chosen platform', async () => {
    mockPlatforms([pc, playstation])
    const user = userEvent.setup()
    const { onSelectPlatform } = renderSelectPlatform(null)

    await user.click(await screen.findByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'PlayStation' }))

    expect(onSelectPlatform).toHaveBeenCalledWith(playstation)
  })

  it('clears the selection when "All Platforms" is chosen', async () => {
    mockPlatforms([pc, playstation])
    const user = userEvent.setup()
    const { onSelectPlatform } = renderSelectPlatform(pc)

    await user.click(await screen.findByRole('combobox'))
    await user.click(
      await screen.findByRole('option', { name: 'All Platforms' }),
    )

    expect(onSelectPlatform).toHaveBeenCalledWith(null)
  })

  it('offers "All Platforms" as an option when nothing is selected', async () => {
    mockPlatforms([pc, playstation])
    const user = userEvent.setup()
    renderSelectPlatform(null)

    await user.click(await screen.findByRole('combobox'))

    expect(
      screen.getByRole('option', { name: 'All Platforms' }),
    ).toBeInTheDocument()
  })

  it('renders nothing when there are no platforms', async () => {
    mockPlatforms([])
    renderSelectPlatform(null)

    await waitForElementToBeRemoved(() => screen.queryByText('loading'))

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })
})
