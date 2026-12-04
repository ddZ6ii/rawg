import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Layers } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'

import { PickerTile } from './picker-tile'

function renderTile(
  props: Partial<React.ComponentProps<typeof PickerTile>> = {},
) {
  const onClick = vi.fn()
  const view = render(
    <PickerTile
      Icon={Layers}
      isSelected={false}
      label="Action"
      onClick={onClick}
      {...props}
    />,
  )
  return { ...view, onClick }
}

describe('PickerTile', () => {
  it('is a toggle button named by its label', () => {
    renderTile()

    expect(screen.getByRole('button', { name: 'Action' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('is pressed when selected', () => {
    renderTile({ isSelected: true })

    expect(screen.getByRole('button', { name: 'Action' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('shows the image as decoration instead of the icon', () => {
    const { container } = renderTile({ imageUrl: 'https://example.com/a.jpg' })

    expect(container.querySelector('img')).toHaveAttribute('alt', '')
    expect(container.querySelector('.lucide-layers')).not.toBeInTheDocument()
  })

  it('shows the icon when there is no image', () => {
    const { container } = renderTile()

    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(container.querySelector('.lucide-layers')).toBeInTheDocument()
  })

  it('calls onClick when clicked', async () => {
    const user = userEvent.setup()
    const { onClick } = renderTile()

    await user.click(screen.getByRole('button', { name: 'Action' }))

    expect(onClick).toHaveBeenCalledOnce()
  })
})
