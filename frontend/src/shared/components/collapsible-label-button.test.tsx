import { act, render, screen } from '@testing-library/react'
import { ArrowUpDown } from 'lucide-react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RenderWithProvider } from '@/tests/utilities'

import { CollapsibleLabelButton } from './collapsible-label-button'

function renderButton(
  props: Partial<React.ComponentProps<typeof CollapsibleLabelButton>> = {},
) {
  const allProps = {
    icon: <ArrowUpDown />,
    label: 'Order by',
    name: 'Order by: Relevance',
    showLabel: true,
    ...props,
  }
  const view = render(<CollapsibleLabelButton {...allProps} />, {
    wrapper: RenderWithProvider,
  })
  return {
    ...view,
    rerenderWith: (next: Partial<typeof allProps>) => {
      view.rerender(<CollapsibleLabelButton {...allProps} {...next} />)
    },
  }
}

describe('CollapsibleLabelButton', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('is named by `name`, which starts with the visible label', () => {
    renderButton()

    expect(
      screen.getByRole('button', { name: 'Order by: Relevance' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Order by')).toBeInTheDocument()
  })

  it('shows no tooltip on focus while the label is visible', () => {
    renderButton({ showLabel: true })

    act(() => {
      screen.getByRole('button').focus()
    })

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('shows a tooltip on focus while icon-only', async () => {
    renderButton({ showLabel: false })

    act(() => {
      screen.getByRole('button').focus()
    })

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Order by: Relevance',
    )
  })

  it('skips the tooltip when focus returns right after its popup closes', () => {
    vi.useFakeTimers()
    const { rerenderWith } = renderButton({
      showLabel: false,
      'aria-expanded': true,
    })

    rerenderWith({ 'aria-expanded': false })
    act(() => {
      screen.getByRole('button').focus()
    })

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('shows the tooltip again on a later focus', async () => {
    const { rerenderWith } = renderButton({
      showLabel: false,
      'aria-expanded': true,
    })
    rerenderWith({ 'aria-expanded': false })
    const button = screen.getByRole('button')
    act(() => {
      button.focus()
    })
    act(() => {
      button.blur()
    })

    vi.useFakeTimers({ now: Date.now() + 1000 })
    act(() => {
      button.focus()
    })
    vi.useRealTimers()

    expect(await screen.findByRole('tooltip')).toBeInTheDocument()
  })
})
