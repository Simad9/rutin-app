import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { monthKey } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import { monthLabel, nextMonth, previousMonth } from '../lib/dates'

const arrow =
  'inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground'

export function MonthSwitcher({ month, path }: { month: string; path: string }) {
  const next = nextMonth(month)
  const canNext = next <= monthKey()
  return (
    <span className="inline-flex items-center gap-1">
      <Link
        to={`${path}?bulan=${previousMonth(month)}`}
        aria-label="Bulan sebelumnya"
        className={arrow}
      >
        <ChevronLeft className="size-4" aria-hidden />
      </Link>
      <span className="capitalize">{monthLabel(month)}</span>
      {canNext ? (
        <Link to={`${path}?bulan=${next}`} aria-label="Bulan berikutnya" className={arrow}>
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span aria-hidden className={cn(arrow, 'opacity-30 hover:bg-transparent')}>
          <ChevronRight className="size-4" />
        </span>
      )}
    </span>
  )
}
