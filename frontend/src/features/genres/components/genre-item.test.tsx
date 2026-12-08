import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Layers } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'

import { GenreItem, GenreItemSkeleton } from './genre-item'

describe('GenreItem', () => {
  it('renders the label and the image when imageUrl is set', () => {
    render(
      <GenreItem
        label="Action"
        imageUrl="https://example.com/action.jpg"
        isSelected={false}
        onClick={vi.fn()}
      />,
    )

    const button = screen.getByRole('button', { name: 'Action' })
    expect(button.querySelector('img')).toBeInTheDocument()
  })

  it('renders the fallback icon instead of an image when imageUrl is not set', () => {
    render(<GenreItem label="Indie" isSelected={false} onClick={vi.fn()} />)

    const button = screen.getByRole('button', { name: 'Indie' })
    expect(button.querySelector('img')).not.toBeInTheDocument()
    expect(button.querySelector('svg')).toBeInTheDocument()
  })

  it('renders the given icon', () => {
    render(
      <GenreItem
        label="All Genres"
        Icon={Layers}
        isSelected={false}
        onClick={vi.fn()}
      />,
    )

    const button = screen.getByRole('button', { name: 'All Genres' })
    expect(button.querySelector('svg.lucide-layers')).toBeInTheDocument()
  })

  it('is pressed when selected', () => {
    render(<GenreItem label="Action" isSelected={true} onClick={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Action' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('is not pressed when not selected', () => {
    render(<GenreItem label="Action" isSelected={false} onClick={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Action' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<GenreItem label="Action" isSelected={false} onClick={onClick} />)

    await user.click(screen.getByRole('button', { name: 'Action' }))

    expect(onClick).toHaveBeenCalledOnce()
  })
})

describe('GenreItemSkeleton', () => {
  it('renders no button', () => {
    render(<GenreItemSkeleton />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
