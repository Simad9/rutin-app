import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { formatRupiah, todayKey } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { Category, ExpenseItem, JournalEntry } from '../db'
import { entryTotal, groupChips } from '../lib/budget'
import { dayLabel } from '../lib/dates'
import { formatRibu } from '../lib/parser'

export function DayList({
  entries,
  items,
  categories,
  activeDate,
}: {
  entries: JournalEntry[]
  items: ExpenseItem[]
  categories: Category[]
  activeDate?: string
}) {
  const today = todayKey()
  if (!entries.length) {
    return <p className="text-sm text-muted-foreground">Belum ada jurnal di bulan ini.</p>
  }
  return (
    <ul className="space-y-3">
      {entries.map((entry) => {
        const own = items.filter((i) => i.entry_id === entry.id)
        const chips = groupChips(own, categories).filter((c) => c.pos !== 'excluded')
        const isToday = entry.date === today
        return (
          <li key={entry.id}>
            <Link
              to={isToday ? '/keuangan' : `/keuangan/jurnal/${entry.date}`}
              aria-current={entry.date === activeDate ? 'page' : undefined}
            >
              <Card
                className={cn(
                  'space-y-1 px-4 py-3 hover:bg-muted/40',
                  entry.date === activeDate && 'border-primary',
                )}
              >
                <div className="flex justify-between gap-2">
                  <span className="font-medium capitalize">
                    {dayLabel(entry.date)}
                    {isToday && ' · Hari ini'}
                  </span>
                  <span className="tabular text-sm font-semibold">
                    {formatRupiah(entryTotal(own, categories))}
                  </span>
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {chips.length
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
