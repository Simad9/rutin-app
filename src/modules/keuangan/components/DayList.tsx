import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { formatRupiah, todayKey } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { Category, ExpenseItem, JournalEntry } from '../db'
import { entryTotal, groupChips } from '../lib/budget'
import { dayLabel, daysIn } from '../lib/dates'
import { formatRibu } from '../lib/parser'

function monthDates(month: string, today: string): string[] {
  const last = today.startsWith(month) ? Number(today.slice(8, 10)) : daysIn(month)
  if (month > today.slice(0, 7)) return []
  return Array.from({ length: last }, (_, i) => `${month}-${String(last - i).padStart(2, '0')}`)
}

export function DayList({
  month,
  entries,
  items,
  categories,
  activeDate,
}: {
  month: string
  entries: JournalEntry[]
  items: ExpenseItem[]
  categories: Category[]
  activeDate?: string
}) {
  const today = todayKey()
  const byDate = new Map(entries.map((e) => [e.date, e]))
  const dates = monthDates(month, today)
  if (!dates.length) {
    return <p className="text-sm text-muted-foreground">Bulan ini belum dimulai.</p>
  }
  return (
    <ul className="space-y-3">
      {dates.map((date) => {
        const entry = byDate.get(date)
        const own = entry ? items.filter((i) => i.entry_id === entry.id) : []
        const chips = groupChips(own, categories).filter((c) => c.pos !== 'excluded')
        const isToday = date === today
        const active = date === activeDate
        return (
          <li key={date}>
            <Link
              to={isToday ? '/keuangan' : `/keuangan/jurnal/${date}`}
              aria-current={active ? 'page' : undefined}
            >
              <Card
                className={cn(
                  'space-y-1 px-4 py-3 hover:bg-muted/40',
                  !entry && 'border-dashed bg-transparent',
                  active && 'border-solid border-primary',
                )}
              >
                <div className="flex justify-between gap-2">
                  <span className={cn('font-medium', !entry && 'text-muted-foreground')}>
                    {dayLabel(date)}
                    {isToday && ' · Hari ini'}
                  </span>
                  {entry && (
                    <span className="tabular text-sm font-semibold">
                      {formatRupiah(entryTotal(own, categories))}
                    </span>
                  )}
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {!entry
                    ? 'Belum ditulis'
                    : chips.length
                      ? chips.map((c) => `${c.label} ${formatRibu(c.amount)}`).join(' - ')
                      : 'Belum ada pengeluaran'}
                </p>
              </Card>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
