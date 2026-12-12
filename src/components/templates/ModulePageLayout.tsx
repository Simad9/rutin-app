import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/core/lib/utils'

export function ModulePageLayout({
  title,
  eyebrow,
  back,
  backMobileOnly = false,
  actions,
  className,
  children,
}: {
  title: ReactNode
  eyebrow?: ReactNode
  back?: string
  backMobileOnly?: boolean
  actions?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('mx-auto w-full max-w-6xl space-y-5', className)}>
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {back && (
            <Link
              to={back}
              aria-label="Kembali"
              className={cn(
                'inline-flex size-11 shrink-0 items-center justify-center rounded-md border bg-muted hover:bg-muted/70',
                backMobileOnly && 'md:hidden',
              )}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </Link>
          )}
          <div className="min-w-0">
            {eyebrow && <p className="text-xs text-muted-foreground md:text-sm">{eyebrow}</p>}
            <h1 className="truncate text-xl font-semibold md:text-2xl">{title}</h1>
          </div>
        </div>
        {actions}
      </header>
      {children}
    </div>
  )
}
