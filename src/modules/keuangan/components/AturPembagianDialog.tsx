import { AlertTriangle, Check } from 'lucide-react'
import { useState } from 'react'
import { AmountInput } from '@/components/molecules/AmountInput'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatRupiah } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { BudgetMonth } from '../db'
import { saveBudget } from '../lib/actions'
import { POS_META, type PosKey } from '../lib/budget'
import { monthName } from '../lib/dates'

type PctField = 'pos_a_pct' | 'pos_b_pct' | 'pos_c_pct' | 'overload_pct'

const FIELDS: { field: PctField; pos: PosKey }[] = [
  { field: 'pos_a_pct', pos: 'A' },
  { field: 'pos_b_pct', pos: 'B' },
  { field: 'pos_c_pct', pos: 'C' },
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  budget: BudgetMonth
}

export function AturPembagianDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && <AturForm {...props} />}
    </Dialog>
  )
}

function PctInput({
  id,
  value,
  onChange,
}: {
  id: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <div className="relative w-20 shrink-0">
      <Input
        id={id}
        inputMode="decimal"
        className="tabular pr-7 text-right"
        value={String(value)}
        onChange={(e) => {
          const n = Number(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))
          onChange(Number.isFinite(n) ? Math.min(n, 100) : 0)
        }}
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
        %
      </span>
    </div>
  )
}

function AturForm({ onOpenChange, budget }: Props) {
  const [draft, setDraft] = useState({
    total_budget: budget.total_budget,
    pos_a_pct: budget.pos_a_pct,
    pos_b_pct: budget.pos_b_pct,
    pos_c_pct: budget.pos_c_pct,
    overload_pct: budget.overload_pct,
  })
  const [busy, setBusy] = useState(false)
  const total = draft.pos_a_pct + draft.pos_b_pct + draft.pos_c_pct
  const ok = Math.abs(total - 100) < 0.001
  const nominal = (pct: number) => formatRupiah(Math.round((draft.total_budget * pct) / 100))
  const set = (field: PctField) => (value: number) => setDraft((d) => ({ ...d, [field]: value }))

  const save = async () => {
    setBusy(true)
    try {
      await saveBudget(budget, draft)
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DialogContent mobile="full" aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>Atur pembagian</DialogTitle>
      </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="budget-bulanan">Budget bulanan {monthName(budget.month)}</Label>
        <AmountInput
          id="budget-bulanan"
          value={draft.total_budget}
          onValueChange={(v) => setDraft((d) => ({ ...d, total_budget: v }))}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Persentase pos</p>
        <Card className="divide-y overflow-hidden">
          {FIELDS.map(({ field, pos }) => (
            <div key={field} className="flex items-center gap-3 px-4 py-3">
              <label htmlFor={field} className="min-w-0 flex-1">
                <span className="block">{POS_META[pos].label}</span>
                <span className="tabular block text-xs text-muted-foreground">
                  {nominal(draft[field])}
                </span>
              </label>
              <PctInput id={field} value={draft[field]} onChange={set(field)} />
            </div>
          ))}
          <div
            className={cn(
              'flex items-center justify-between bg-muted px-4 py-3 font-medium',
              ok ? 'text-foreground' : 'text-warning',
            )}
            aria-live="polite"
          >
            <span className="flex items-center gap-2">
              {ok ? (
                <Check className="size-4" aria-hidden />
              ) : (
                <AlertTriangle className="size-4" aria-hidden />
              )}
              {ok
                ? 'Total sudah pas'
                : total < 100
                  ? `Kurang ${Number((100 - total).toFixed(2))}% lagi`
                  : `Lebih ${Number((total - 100).toFixed(2))}%`}
            </span>
            <span className={cn('tabular', ok ? 'text-primary' : 'text-warning')}>
              {Number(total.toFixed(2))}%
            </span>
          </div>
        </Card>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Di luar 100%</p>
        <Card className="flex items-center gap-3 border-dashed px-4 py-3">
          <label htmlFor="overload_pct" className="min-w-0 flex-1">
            <span className="block">{POS_META.overload.label}</span>
            <span className="tabular block text-xs text-muted-foreground">
              {nominal(draft.overload_pct)} · menampung luberan pos {draft.pos_b_pct}%
            </span>
          </label>
          <PctInput id="overload_pct" value={draft.overload_pct} onChange={set('overload_pct')} />
        </Card>
      </div>

      <DialogDescription>
        Berlaku untuk {monthName(budget.month)} dan template bulan berikutnya. Bulan yang sudah
        lewat tetap memakai persentasenya sendiri.
      </DialogDescription>

      <Button className="mt-auto w-full md:mt-0" disabled={!ok || busy} onClick={() => void save()}>
        Simpan pembagian
      </Button>
    </DialogContent>
  )
}
