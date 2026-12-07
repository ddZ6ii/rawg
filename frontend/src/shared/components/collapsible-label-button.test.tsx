import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ArrowUpDown } from 'lucide-react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RenderWithProvider } from '@/tests/utilities'

import { CollapsibleLabelButton } from './collapsible-label-button'

function renderButton(
  props: Partial<React.ComponentProps<typeof CollapsibleLabelButton>> = {},
) {
  const allProps = {
    Icon: ArrowUpDown,
    label: 'Order By',
    name: 'Order By: Relevance',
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
    vi.restoreAllMocks()
  })

  it('is named by `name`, which starts with the visible label', () => {
    renderButton()

    expect(
      screen.getByRole('button', { name: 'Order By: Relevance' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Order By')).toBeInTheDocument()
  })

  describe('on keyboard focus', () => {
    it('shows a tooltip while icon-only', async () => {
      const user = userEvent.setup()
      renderButton({ showLabel: false })

      await user.tab()

      expect(screen.getByRole('button')).toHaveFocus()
      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Order By: Relevance',
      )
    })

    it('is not described by its tooltip, which repeats its name', async () => {
      const user = userEvent.setup()
      renderButton({ showLabel: false })

      await user.tab()
      await screen.findByRole('tooltip')

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-describedby')
    })

    it('shows no tooltip while the label is visible', async () => {
      const user = userEvent.setup()
      renderButton({ showLabel: true })

      await user.tab()

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    it('shows no tooltip when the label collapses after the button lost focus', async () => {
      const user = userEvent.setup()
      const { rerenderWith } = renderButton({ showLabel: true })

      await user.tab()
      await user.tab()
      rerenderWith({ showLabel: false })

      expect(screen.getByRole('button')).not.toHaveFocus()
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  describe('on pointer focus', () => {
    it('shows no tooltip when focus follows a pointer press', async () => {
      const user = userEvent.setup()
      renderButton({ showLabel: false })
      const button = screen.getByRole('button')

      // Focus moved by code after a press elsewhere, e.g. a menu item
      // returning focus to its trigger
      await user.pointer({ keys: '[MouseLeft]', target: document.body })
      act(() => {
        button.focus()
      })

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    it('shows no tooltip on a touch tap', async () => {
      const user = userEvent.setup()
      renderButton({ showLabel: false })

      await user.pointer({
        keys: '[TouchA]',
        target: screen.getByRole('button'),
      })

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  describe('on mouse hover', () => {
    it('shows a tooltip while icon-only, until the mouse leaves', async () => {
      const user = userEvent.setup()
      renderButton({ showLabel: false })
      const button = screen.getByRole('button')

      await user.hover(button)
      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Order By: Relevance',
      )

      await user.unhover(button)
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    it('shows no tooltip while the label is visible', async () => {
      const user = userEvent.setup()
      renderButton({ showLabel: true })

      await user.hover(screen.getByRole('button'))

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })
})
