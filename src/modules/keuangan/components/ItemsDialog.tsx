import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatRupiah } from '@/core/lib/format'
import type { Category, ExpenseItem, JournalEntry } from '../db'
import { setItemExcluded } from '../lib/actions'
import { dayLabel } from '../lib/dates'

export function ItemsDialog({
  open,
  onOpenChange,
  title,
  description,
  empty,
  excluded,
  items,
  entries,
  categories,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  empty: string
  excluded: boolean
  items: ExpenseItem[]
  entries: JournalEntry[]
  categories: Category[]
}) {
  const dateOf = new Map(entries.map((e) => [e.id, e.date]))
  const nameOf = new Map(categories.map((c) => [c.id, c.name]))
  const sorted = [...items].sort((a, b) =>
    (dateOf.get(b.entry_id) ?? '').localeCompare(dateOf.get(a.entry_id) ?? ''),
  )
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent mobile="sheet">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogDescription>{description}</DialogDescription>
        {sorted.length ? (
          <ul className="divide-y rounded-md border">
            {sorted.map((item) => {
              const date = dateOf.get(item.entry_id)
              return (
                <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm">
                      {item.source_text ||
                        (item.category_id ? nameOf.get(item.category_id) : 'lainnya')}
                    </span>
                    {date && (
                      <span className="block text-xs text-muted-foreground">{dayLabel(date)}</span>
                    )}
                  </span>
                  <span className="tabular shrink-0 text-sm font-medium">
                    {formatRupiah(item.amount)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void setItemExcluded(item, !excluded)}
                  >
                    {excluded ? 'Hitung lagi' : 'Tidak dihitung'}
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{empty}</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
