import type * as React from 'react'
import { cn } from '@/core/lib/utils'

function Chip({
  className,
  selected = false,
  dashed = false,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> & { selected?: boolean; dashed?: boolean }) {
  return (
    <button
      type={type}
      data-slot="chip"
      aria-pressed={selected}
      className={cn(
        'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-muted text-foreground hover:bg-muted/70',
        dashed && 'border-dashed bg-transparent text-muted-foreground hover:bg-muted',
        className,
      )}
      {...props}
    />
  )
}

export { Chip }
