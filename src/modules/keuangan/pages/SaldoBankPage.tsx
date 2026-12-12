import { Landmark } from 'lucide-react'
import { useState } from 'react'
import { AmountInput } from '@/components/molecules/AmountInput'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { SectionTitle } from '@/components/molecules/SectionTitle'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Link } from 'react-router'
import { formatRupiahCents } from '@/core/lib/format'
import type { BankAccount } from '../db'
import { removeRow, saveBankAccount, updateBalances } from '../lib/actions'
import { summarizeBank } from '../lib/budget'
import { useBankAccounts } from '../lib/hooks'

export default function SaldoBankPage() {
  const accounts = useBankAccounts()
  const [account, setAccount] = useState<BankAccount | 'baru' | null>(null)
  const [updating, setUpdating] = useState(false)
  const total = summarizeBank(accounts?.map((a) => a.balance) ?? [], []).totalMoney

  return (
    <ModulePageLayout title="Saldo bank" back="/lainnya" backMobileOnly className="max-w-xl">
      <Card className="space-y-1 p-4">
        <p className="text-sm text-muted-foreground">Total uang</p>
        <p className="tabular text-3xl font-semibold">{formatRupiahCents(total)}</p>
        <p className="text-xs text-muted-foreground">
          Diisi manual dari m-banking. Tidak dipotong budget dan tidak di-reset tiap bulan. Dana
          disimpan diatur di{' '}
          <Link to="/keuangan/rencana" className="text-primary underline-offset-4 hover:underline">
            Rencana
          </Link>
          .
        </p>
      </Card>

      <section className="space-y-3">
        <SectionTitle>Rekening</SectionTitle>
        {accounts && accounts.length > 0 && (
          <ListGroup>
            {accounts.map((a) => (
              <ListRow
                key={a.id}
                icon={Landmark}
                title={a.name}
                description={`Admin ${formatRupiahCents(a.monthly_admin_fee)}/bulan`}
                value={formatRupiahCents(a.balance)}
                onClick={() => setAccount(a)}
              />
            ))}
          </ListGroup>
        )}
        <Button variant="ghost" className="w-full justify-start" onClick={() => setAccount('baru')}>
          + Tambah rekening
        </Button>
      </section>

      {accounts && accounts.length > 0 && (
        <Button className="w-full md:w-auto" onClick={() => setUpdating(true)}>
          Perbarui saldo
        </Button>
      )}

      <AccountDialog account={account} onClose={() => setAccount(null)} />
      {accounts && (
        <BalancesDialog open={updating} onOpenChange={setUpdating} accounts={accounts} />
      )}
    </ModulePageLayout>
  )
}

function AccountDialog({
  account,
  onClose,
}: {
  account: BankAccount | 'baru' | null
  onClose: () => void
}) {
  return (
    <Dialog open={account !== null} onOpenChange={(o) => !o && onClose()}>
      {account !== null && (
        <AccountForm account={account === 'baru' ? null : account} onClose={onClose} />
      )}
    </Dialog>
  )
}

function AccountForm({ account, onClose }: { account: BankAccount | null; onClose: () => void }) {
  const [name, setName] = useState(account?.name ?? '')
  const [balance, setBalance] = useState(account?.balance ?? 0)
  const [fee, setFee] = useState(account?.monthly_admin_fee ?? 0)
  const [busy, setBusy] = useState(false)
  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
      onClose()
    } finally {
      setBusy(false)
    }
  }
  return (
    <DialogContent mobile="sheet" aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>{account ? 'Ubah rekening' : 'Tambah rekening'}</DialogTitle>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void run(() =>
            saveBankAccount({
              id: account?.id,
              name: name.trim(),
              balance,
              monthly_admin_fee: fee,
            }),
          )
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="rek-nama">Nama rekening</Label>
          <Input
            id="rek-nama"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="BCA"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rek-saldo">Saldo</Label>
          <AmountInput id="rek-saldo" decimals={2} value={balance} onValueChange={setBalance} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rek-admin">Biaya admin per bulan</Label>
          <AmountInput id="rek-admin" decimals={2} value={fee} onValueChange={setFee} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {account ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void run(() => removeRow('bank_accounts', account.id))}
            >
              Hapus
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
          )}
          <Button type="submit" disabled={busy || !name.trim()}>
            Simpan
          </Button>
        </div>
      </form>
    </DialogContent>
  )
}

function BalancesDialog({
  open,
  onOpenChange,
  accounts,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: BankAccount[]
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <BalancesForm accounts={accounts} onClose={() => onOpenChange(false)} />}
    </Dialog>
  )
}

function BalancesForm({ accounts, onClose }: { accounts: BankAccount[]; onClose: () => void }) {
  const [values, setValues] = useState<Record<string, number>>(
    Object.fromEntries(accounts.map((a) => [a.id, a.balance])),
  )
  const [busy, setBusy] = useState(false)
  return (
    <DialogContent mobile="sheet" aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>Perbarui saldo</DialogTitle>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          setBusy(true)
          void updateBalances(values)
            .then(onClose)
            .finally(() => setBusy(false))
        }}
      >
        {accounts.map((a) => (
          <div key={a.id} className="space-y-2">
            <Label htmlFor={`saldo-${a.id}`}>{a.name}</Label>
            <AmountInput
              id={`saldo-${a.id}`}
              decimals={2}
              value={values[a.id] ?? 0}
              onValueChange={(v) => setValues((s) => ({ ...s, [a.id]: v }))}
            />
          </div>
        ))}
        <Button type="submit" className="w-full" disabled={busy}>
          Simpan saldo
        </Button>
      </form>
    </DialogContent>
  )
}
