import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { ErrorKind } from '@/shared/utilities'
import { createHttpError, createValidationError } from '@/tests/utilities'

import { ErrorIcon } from './error-icon'

function renderIcon(error: unknown) {
  const { container } = render(<ErrorIcon error={error} />)
  return container.querySelector('svg')
}

describe('ErrorIcon', () => {
  it.each<[ErrorKind, unknown, string]>([
    ['network', createHttpError(undefined), 'lucide-wifi-off'],
    ['server', createHttpError(503), 'lucide-server-crash'],
    ['server', createValidationError(), 'lucide-server-crash'],
    ['client', createHttpError(400), 'lucide-triangle-alert'],
    ['unknown', new Error('boom'), 'lucide-circle-question-mark'],
  ])('shows the %s icon (%#)', (kind, error, iconClass) => {
    const icon = renderIcon(error)

    expect(icon).toHaveAttribute('data-kind', kind)
    expect(icon).toHaveClass(iconClass)
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })
})
