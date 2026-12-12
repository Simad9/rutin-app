import { X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import type * as React from 'react'
import { cn } from '@/core/lib/utils'

function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

const MOBILE_LAYOUT = {
  sheet:
    'max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[92svh] max-md:rounded-t-lg max-md:border-b-0',
  full: 'max-md:inset-0 max-md:border-0',
} as const

function DialogContent({
  className,
  children,
  mobile = 'sheet',
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & { mobile?: keyof typeof MOBILE_LAYOUT }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-background/80"
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          'fixed z-50 flex flex-col gap-4 overflow-y-auto border bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-card-foreground outline-none md:top-1/2 md:left-1/2 md:max-h-[90svh] md:w-[440px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-lg md:p-6',
          MOBILE_LAYOUT[mobile],
          className,
        )}
        {...props}
      >
        {mobile === 'sheet' && (
          <span
            aria-hidden
            className="mx-auto -mb-2 h-1 w-10 shrink-0 rounded-full bg-border md:hidden"
          />
        )}
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

function DialogHeader({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex items-center justify-between gap-2', className)} {...props}>
      {children}
      <DialogPrimitive.Close
        className="inline-flex size-11 items-center justify-center rounded-md border bg-muted text-foreground hover:bg-muted/70"
        aria-label="Tutup"
      >
        <X className="size-4" aria-hidden />
      </DialogPrimitive.Close>
    </div>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg font-semibold', className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-xs text-muted-foreground', className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('grid grid-cols-2 gap-3', className)} {...props} />
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
}
