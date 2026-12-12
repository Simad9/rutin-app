import type * as React from 'react'
import { cn } from '@/core/lib/utils'

function Card({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn('rounded-md border bg-card text-card-foreground', className)}
      {...props}
    />
  )
}

function IconBox({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-muted text-foreground [&_svg]:size-5',
        className,
      )}
      {...props}
    />
  )
}

export { Card, IconBox }
