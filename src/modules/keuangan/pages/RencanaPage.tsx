import { useState } from 'react'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { SectionTitle } from '@/components/molecules/SectionTitle'
import { NameAmountDialog } from '@/components/organisms/NameAmountDialog'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatRupiah, formatRupiahCents } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { BankHold, PlannedPayment } from '../db'
import { removeRow, saveBankHold, savePlannedPayment } from '../lib/actions'
import { MonthSwitcher } from '../components/MonthSwitcher'
import { useBankHolds, useBankSummary, usePlannedPayments, useSelectedMonth } from '../lib/hooks'

export default function RencanaPage() {
  const month = useSelectedMonth()
  const payments = usePlannedPayments(month)
  const holds = useBankHolds(month)
  const bank = useBankSummary(month)
  const [editing, setEditing] = useState<PlannedPayment | null>(null)
  const [open, setOpen] = useState(false)
  const [hold, setHold] = useState<BankHold | 'baru' | null>(null)
  const total = payments?.reduce((s, p) => s + p.amount, 0) ?? 0
  const editingHold = hold === 'baru' ? null : hold

  const openWith = (row: PlannedPayment | null) => {
    setEditing(row)
    setOpen(true)
  }

  return (
    <ModulePageLayout
      eyebrow={<MonthSwitcher month={month} path="/keuangan/rencana" />}
      title="Rencana pembayaran"
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="h-fit space-y-3 xl:order-2">
          <SectionTitle>Dana disimpan</SectionTitle>
          {bank && holds && (
            <Card className="space-y-2 p-4">
              <div className="tabular flex justify-between text-sm text-muted-foreground">
                <span>Total uang di bank</span>
                <span className="text-foreground">{formatRupiahCents(bank.totalMoney)}</span>
              </div>
              {holds.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHold(h)}
                  className="tabular flex w-full justify-between rounded-sm text-left text-sm text-muted-foreground hover:text-foreground"
                >
                  <span>− {h.label}</span>
                  <span className="text-foreground">{formatRupiahCents(h.amount)}</span>
                </button>
              ))}
              <div className="tabular flex justify-between border-t pt-3 font-semibold">
                <span>Uang save tinggal</span>
                <span className={cn('text-lg', bank.saved < 0 ? 'text-warning' : 'text-primary')}>
                  {formatRupiahCents(bank.saved)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Uang bank tidak dipotong budget. Hanya dikurangi dana yang disimpan bulan ini.
              </p>
            </Card>
          )}
          <Button variant="ghost" className="w-full justify-start" onClick={() => setHold('baru')}>
            + Tambah dana disimpan
          </Button>
        </section>

        <section className="space-y-3 xl:order-1">
          <SectionTitle aside={`Total ${formatRupiah(total)}`}>Daftar bulan ini</SectionTitle>
          {payments?.length ? (
            <ListGroup>
              {payments.map((p) => (
                <ListRow
                  key={p.id}
                  title={p.name}
                  value={formatRupiah(p.amount)}
                  chevron={false}
                  onClick={() => openWith(p)}
                />
              ))}
            </ListGroup>
          ) : (
            payments && (
              <p className="text-sm text-muted-foreground">Belum ada rencana bulan ini.</p>
            )
          )}
          <Button variant="secondary" className="w-full xl:w-auto" onClick={() => openWith(null)}>
            + Tambah rencana
          </Button>
        </section>
      </div>

      <NameAmountDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Ubah rencana' : 'Tambah rencana'}
        initial={editing && { name: editing.name, amount: editing.amount }}
        onSave={(v) => savePlannedPayment(month, { id: editing?.id, ...v })}
        onDelete={editing ? () => removeRow('planned_payments', editing.id) : undefined}
      />
      <NameAmountDialog
        open={hold !== null}
        onOpenChange={(o) => !o && setHold(null)}
        title={editingHold ? 'Ubah dana disimpan' : 'Tambah dana disimpan'}
        nameLabel="Keterangan"
        initial={editingHold && { name: editingHold.label, amount: editingHold.amount }}
        onSave={(v) =>
          saveBankHold(month, { id: editingHold?.id, label: v.name, amount: v.amount })
        }
        onDelete={editingHold ? () => removeRow('bank_holds', editingHold.id) : undefined}
      />
    </ModulePageLayout>
  )
}
