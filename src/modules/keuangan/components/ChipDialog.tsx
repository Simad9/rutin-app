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
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatRupiah } from '@/core/lib/format'
import type { BudgetMonth, Category, Pos, PosOverride } from '../db'
import {
  addChip,
  deleteChip,
  saveCategory,
  setItemExcluded,
  updateChip,
  type ChipInput,
} from '../lib/actions'
import { POS_META, posPct, type ChipGroup } from '../lib/budget'

const POS_CHOICES: PosOverride[] = ['A', 'B', 'C', 'excluded']
const NONE = '__none'
const NEW = '__new'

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
  const [categoryId, setCategoryId] = useState(group?.categoryId ?? NONE)
  const [newName, setNewName] = useState(group?.unknown ? group.label : '')
  const [keyword, setKeyword] = useState(group?.unknown ? group.label : '')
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

  const isNew = categoryId === NEW
  const canSave = amount > 0 && (!isNew || newName.trim().length > 0)

  const save = async () => {
    let id: string | null = categoryId === NONE ? null : categoryId
    if (isNew) {
      const categoryPos: Pos = pos === 'A' || pos === 'B' ? pos : 'C'
      const created = await saveCategory({
        name: newName.trim().toLowerCase(),
        pos: categoryPos,
        is_daily_meal: false,
        keywords: [],
      })
      id = created.id
    }
    const input: ChipInput = { categoryId: id, amount, pos, keyword: keyword.trim() || undefined }
    await (group ? updateChip(group, input) : addChip(date, input))
  }

  return (
    <DialogContent mobile="sheet" aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>{group ? 'Ubah chip' : 'Tambah chip'}</DialogTitle>
      </DialogHeader>

      {group?.unknown && (
        <p className="rounded-sm border border-warning/60 px-3 py-2 text-sm text-warning">
          Kata “{group.label}” belum dikenal. Pilih kategori yang ada atau buat kategori baru, lalu
          simpan sebagai kata kunci.
        </p>
      )}

      {group && group.items.length > 1 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Isi chip ({group.items.length} pengeluaran)
          </p>
          <ul className="divide-y rounded-sm bg-muted">
            {group.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                <span className="min-w-0 flex-1 text-sm">
                  {item.source_text ? `“${item.source_text}”` : 'Ditambah manual'}
                </span>
                <span className="tabular shrink-0 text-sm font-medium">
                  {formatRupiah(item.amount)}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void run(() => setItemExcluded(item, group.pos !== 'excluded'))}
                >
                  {group.pos === 'excluded' ? 'Hitung lagi' : 'Tidak dihitung'}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        sources.length > 0 && (
          <div className="rounded-sm bg-muted px-3 py-2">
            <p className="text-xs text-muted-foreground">Dari jurnal</p>
            <p className="text-sm">{sources.map((s) => `“${s}”`).join(' + ')}</p>
          </div>
        )
      )}

      <div className="space-y-2">
        <Label htmlFor="chip-kategori">Kategori</Label>
        <Select
          value={categoryId}
          onValueChange={(next) => {
            setCategoryId(next)
            if (next !== NEW) setPos(categories.find((c) => c.id === next)?.pos ?? 'C')
          }}
        >
          <SelectTrigger id="chip-kategori">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NEW}>+ Kategori baru</SelectItem>
            <SelectItem value={NONE}>lainnya (tidak dikenal)</SelectItem>
            <SelectSeparator />
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isNew && (
        <div className="space-y-2">
          <Label htmlFor="chip-kategori-baru">Nama kategori baru</Label>
          <Input
            id="chip-kategori-baru"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            autoComplete="off"
          />
        </div>
      )}

      {categoryId !== NONE && (
        <div className="space-y-2">
          <Label htmlFor="chip-kata-kunci">Kata kunci</Label>
          <Input
            id="chip-kata-kunci"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="misal: payung"
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">
            Kata ini dikenali sebagai kategori di atas mulai jurnal berikutnya.
          </p>
        </div>
      )}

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
        {isNew
          ? 'Kategori baru masuk ke pos yang dipilih. Pos “Tidak dihitung” membuat kategori masuk pos 10%.'
          : 'Koreksi kategori disimpan sebagai kata kunci baru, jadi tebakan berikutnya makin tepat.'}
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
        <Button disabled={busy || !canSave} onClick={() => void run(save)}>
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
