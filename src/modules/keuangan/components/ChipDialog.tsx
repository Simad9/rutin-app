import { useState } from 'react'
import { AmountInput } from '@/components/molecules/AmountInput'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/select'
import type { BudgetMonth, Category, PosOverride } from '../db'
import { addChip, deleteChip, updateChip } from '../lib/actions'
import { POS_META, posPct, type ChipGroup } from '../lib/budget'

const POS_CHOICES: PosOverride[] = ['A', 'B', 'C', 'excluded']

interface ChipDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: string
  group: ChipGroup | null
  categories: Category[]
  budget: BudgetMonth | undefined
}

export function ChipDialog(props: ChipDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && <ChipForm key={props.group?.key ?? 'baru'} {...props} />}
    </Dialog>
  )
}

function ChipForm({ onOpenChange, date, group, categories, budget }: ChipDialogProps) {
  const [categoryId, setCategoryId] = useState(group?.categoryId ?? '')
  const [amount, setAmount] = useState(group?.amount ?? 0)
  const [pos, setPos] = useState<PosOverride>(group?.pos ?? 'C')
  const [busy, setBusy] = useState(false)
  const sources = group?.items.map((i) => i.source_text).filter(Boolean) ?? []

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  const input = { categoryId: categoryId || null, amount, pos }

  return (
    <DialogContent mobile="sheet" aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>{group ? 'Ubah chip' : 'Tambah chip'}</DialogTitle>
      </DialogHeader>

      {sources.length > 0 && (
        <div className="rounded-sm bg-muted px-3 py-2">
          <p className="text-xs text-muted-foreground">Dari jurnal</p>
          <p className="text-sm">{sources.map((s) => `“${s}”`).join(' + ')}</p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="chip-kategori">Kategori</Label>
        <NativeSelect
          id="chip-kategori"
          value={categoryId}
          onChange={(e) => {
            const next = e.target.value
            setCategoryId(next)
            setPos(categories.find((c) => c.id === next)?.pos ?? 'C')
          }}
        >
          <option value="">lainnya (tidak dikenal)</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-2">
        <Label htmlFor="chip-nominal">Nominal</Label>
        <AmountInput id="chip-nominal" value={amount} onValueChange={setAmount} />
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Masuk ke pos</legend>
        <div className="flex flex-wrap gap-2">
          {POS_CHOICES.map((p) => (
            <Chip key={p} selected={pos === p} onClick={() => setPos(p)}>
              {p === 'excluded' || !budget ? '' : `${posPct(budget, p)}% `}
              {POS_META[p].short}
            </Chip>
          ))}
        </div>
      </fieldset>

      <DialogDescription>
        Koreksi kategori disimpan sebagai kata kunci baru, jadi tebakan berikutnya makin tepat.
      </DialogDescription>

      <DialogFooter>
        {group ? (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void run(() => deleteChip(group))}
          >
            Hapus
          </Button>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={() => onOpenChange(false)}>
            Batal
          </Button>
        )}
        <Button
          disabled={busy || amount <= 0}
          onClick={() => void run(() => (group ? updateChip(group, input) : addChip(date, input)))}
        >
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
