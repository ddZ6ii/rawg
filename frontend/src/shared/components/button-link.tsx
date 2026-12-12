import { createLink } from '@tanstack/react-router'
import type { VariantProps } from 'class-variance-authority'

import { cn } from '@/shared/lib'

import { buttonVariants } from './ui'

type BasicLinkProps = Omit<React.ComponentProps<'a'>, 'href'> &
  VariantProps<typeof buttonVariants>

function BasicLinkComponent({
  ref,
  children,
  className,
  size,
  variant = 'default',
  ...props
}: BasicLinkProps) {
  return (
    <a
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {children}
    </a>
  )
}

export const ButtonLink = createLink(BasicLinkComponent)
