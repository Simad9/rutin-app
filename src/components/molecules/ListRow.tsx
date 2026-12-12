import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { IconBox } from '@/components/ui/card'
import { cn } from '@/core/lib/utils'

interface ListRowProps {
  title: ReactNode
  description?: ReactNode
  value?: ReactNode
  icon?: LucideIcon
  to?: string
  onClick?: () => void
  active?: boolean
  chevron?: boolean
  className?: string
}

export function ListRow({
  title,
  description,
  value,
  icon: Icon,
  to,
  onClick,
  active = false,
  chevron = Boolean(to || onClick),
  className,
}: ListRowProps) {
  const body = (
    <>
      {Icon && (
        <IconBox>
          <Icon />
        </IconBox>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base">{title}</span>
        {description && (
          <span className="line-clamp-2 block text-sm text-muted-foreground">{description}</span>
        )}
      </span>
      {value !== undefined && <span className="tabular shrink-0 text-sm font-medium">{value}</span>}
      {chevron && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
    </>
  )
  const classes = cn(
    'flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors',
    (to || onClick) && 'hover:bg-muted/60 focus-visible:bg-muted/60 outline-none',
    active && 'bg-muted',
    className,
  )
  if (to) {
    return (
      <Link to={to} className={classes} aria-current={active ? 'page' : undefined}>
        {body}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {body}
      </button>
    )
  }
  return <div className={classes}>{body}</div>
}

export function ListGroup({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('divide-y overflow-hidden rounded-md border bg-card', className)}>
      {children}
    </div>
  )
}
