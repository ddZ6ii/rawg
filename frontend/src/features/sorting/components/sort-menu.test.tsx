import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { GamesSortOrders } from '@rawg/shared'

import { RenderWithProvider } from '@/tests/utilities'

import { SortMenu } from './sort-menu'

function renderSortMenu(
  sortOrder: GamesSortOrders | null = null,
  showLabel = true,
) {
  const onSelectSortOrder = vi.fn()
  const view = render(
    <SortMenu
      sortOrder={sortOrder}
      onSelectSortOrder={onSelectSortOrder}
      showLabel={showLabel}
    />,
    { wrapper: RenderWithProvider },
  )
  return { ...view, onSelectSortOrder }
}

describe('SortMenu', () => {
  it('names the button after the current sort order', () => {
    renderSortMenu('name')

    expect(
      screen.getByRole('button', { name: 'Order By: Name' }),
    ).toBeInTheDocument()
  })

  it('defaults to relevance', () => {
    renderSortMenu(null)

    expect(
      screen.getByRole('button', { name: 'Order By: Relevance' }),
    ).toBeInTheDocument()
  })

  it('checks the current sort order in the menu', async () => {
    const user = userEvent.setup()
    renderSortMenu('-rating')

    await user.click(screen.getByRole('button', { name: /order by/i }))

    expect(
      await screen.findByRole('menuitemradio', { name: 'Average rating' }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(6)
  })

  it('calls onSelectSortOrder with the chosen order', async () => {
    const user = userEvent.setup()
    const { onSelectSortOrder } = renderSortMenu(null)

    await user.click(screen.getByRole('button', { name: /order by/i }))
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'Release date' }),
    )

    expect(onSelectSortOrder).toHaveBeenCalledWith('-released')
  })

  it('calls onSelectSortOrder with null when relevance is chosen', async () => {
    const user = userEvent.setup()
    const { onSelectSortOrder } = renderSortMenu('name')

    await user.click(screen.getByRole('button', { name: /order by/i }))
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'Relevance' }),
    )

    expect(onSelectSortOrder).toHaveBeenCalledWith(null)
  })

  it('shows no tooltip when focus returns after picking an option by touch', async () => {
    const user = userEvent.setup()
    renderSortMenu(null, false)
    const trigger = screen.getByRole('button', { name: /order by/i })

    await user.pointer({ keys: '[TouchA]', target: trigger })
    await user.pointer({
      keys: '[TouchA]',
      target: await screen.findByRole('menuitemradio', { name: /name/i }),
    })

    await waitFor(() => {
      expect(trigger).toHaveFocus()
    })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('shows a tooltip when focus returns after closing the menu with the keyboard', async () => {
    const user = userEvent.setup()
    renderSortMenu(null, false)
    const trigger = screen.getByRole('button', { name: /order by/i })

    await user.pointer({ keys: '[TouchA]', target: trigger })
    await screen.findByRole('menu')
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(trigger).toHaveFocus()
    })
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Order By: Relevance',
    )
  })
})
