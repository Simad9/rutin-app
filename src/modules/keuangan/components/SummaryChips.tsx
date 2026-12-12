import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Chip } from '@/components/ui/chip'
import { formatRupiah } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { BudgetMonth, Category, ExpenseItem } from '../db'
import { groupChips, type ChipGroup } from '../lib/budget'
import { formatRibu } from '../lib/parser'
import { ChipDialog } from './ChipDialog'

export function SummaryChips({
  date,
  items,
  categories,
  budget,
}: {
  date: string
  items: ExpenseItem[]
  categories: Category[]
  budget: BudgetMonth | undefined
}) {
  const [editing, setEditing] = useState<ChipGroup | null>(null)
  const [open, setOpen] = useState(false)
  const chips = groupChips(items, categories)
  const unknownCount = chips.filter((c) => c.unknown && c.pos !== 'excluded').length
  const total = chips.filter((c) => c.pos !== 'excluded').reduce((s, c) => s + c.amount, 0)

  const openWith = (group: ChipGroup | null) => {
    setEditing(group)
    setOpen(true)
  }

  return (
    <section aria-label="Ringkasan otomatis" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-5" strokeWidth={1.75} aria-hidden />
          Ringkasan otomatis
        </h2>
        <span className="tabular font-semibold">{formatRupiah(total)}</span>
      </div>
      <div className="flex flex-wrap gap-2" aria-live="polite">
        {chips.map((chip) => (
          <Chip
            key={chip.key}
            onClick={() => openWith(chip)}
            aria-label={chip.unknown ? `${chip.label}, belum dikenal` : undefined}
            className={cn(
              chip.pos === 'excluded' && 'line-through opacity-70',
              chip.unknown && 'border-warning text-warning',
            )}
          >
            {chip.label}
            {chip.unknown && ' ?'}
            <span className="tabular font-semibold text-primary">{formatRibu(chip.amount)}</span>
          </Chip>
        ))}
        <Chip dashed onClick={() => openWith(null)}>
          + Tambah
        </Chip>
      </div>
      {unknownCount > 0 ? (
        <p className="text-xs text-warning" aria-live="polite">
          {unknownCount} belum dikenal, ketuk untuk pilih kategori.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Ketuk chip untuk ubah kategori, angka, atau pos.
        </p>
      )}
      <ChipDialog
        open={open}
        onOpenChange={setOpen}
        date={date}
        group={editing}
        categories={categories}
        budget={budget}
      />
    </section>
  )
}
