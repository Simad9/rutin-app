import { useState } from 'react'
import { AmountInput } from '@/components/molecules/AmountInput'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export interface NameAmountValue {
  name: string
  amount: number
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  nameLabel?: string
  amountLabel?: string
  /** Sembunyikan kolom nama (hanya nominal). */
  hideName?: boolean
  initial: NameAmountValue | null
  onSave: (value: NameAmountValue) => Promise<void>
  onDelete?: () => Promise<void>
}

export function NameAmountDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && <Form {...props} />}
    </Dialog>
  )
}

function Form({
  onOpenChange,
  title,
  nameLabel = 'Nama',
  amountLabel = 'Nominal',
  hideName = false,
  initial,
  onSave,
  onDelete,
}: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [amount, setAmount] = useState(initial?.amount ?? 0)
  const [busy, setBusy] = useState(false)

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DialogContent mobile="sheet" aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void run(() => onSave({ name: name.trim(), amount }))
        }}
      >
        {!hideName && (
          <div className="space-y-2">
            <Label htmlFor="na-name">{nameLabel}</Label>
            <Input
              id="na-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
            />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="na-amount">{amountLabel}</Label>
          <AmountInput id="na-amount" value={amount} onValueChange={setAmount} />
        </div>
        <DialogFooter>
          {onDelete && initial ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void run(onDelete)}
            >
              Hapus
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
          )}
          <Button type="submit" disabled={busy || (hideName ? amount <= 0 : !name.trim())}>
            Simpan
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
