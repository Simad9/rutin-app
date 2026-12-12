import { FileText, Sheet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card, IconBox } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { logError } from '@/core/errors/errorLog'
import { formatRupiah } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import { dayLabel, monthLabel } from '../lib/dates'
import {
  applyDocsImport,
  applyTabunganImport,
  planDocsImport,
  planTabunganImport,
  type DocsPlan,
  type TabunganPlan,
} from '../lib/importApply'
import { parseDocsJournal, parseTabunganCsv, type TabunganImport } from '../lib/importer'

function StepCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <Card className="space-y-4 p-4">
      <div className="flex gap-3">
        <IconBox>
          <Icon />
        </IconBox>
        <div>
          <h2 className="text-base font-medium">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </Card>
  )
}

function useRun() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const run = async (task: () => Promise<string>) => {
    setBusy(true)
    setMessage(null)
    try {
      setMessage(await task())
    } catch (error) {
      logError('impor', error)
      setMessage('Impor gagal. Lihat catatan error di Sinkron & backup.')
    } finally {
      setBusy(false)
    }
  }
  return { busy, message, run }
}

function DocsImport() {
  const [plan, setPlan] = useState<DocsPlan | null>(null)
  const { busy, message, run } = useRun()

  const load = async (file: File | undefined) => {
    if (!file) return
    setPlan(await planDocsImport(parseDocsJournal(await file.text())))
  }

  const fresh = plan?.days.filter((d) => d.status === 'baru') ?? []
  const mismatched = fresh.filter((d) => !d.matches).length

  return (
    <StepCard
      icon={FileText}
      title="Jurnal dari Google Docs"
      description="Di Docs: File › Download › Teks biasa (.txt)"
    >
      <Input
        type="file"
        accept=".txt,text/plain"
        onChange={(e) => void load(e.target.files?.[0])}
      />
      {plan && (
        <div className="space-y-3">
          <p className="text-sm">
            {plan.days.length} hari terbaca, {fresh.length} baru, {plan.days.length - fresh.length}{' '}
            sudah ada di aplikasi (dilewati).
            {mismatched > 0 &&
              ` ${mismatched} hari beda dengan tebakan aplikasi; angka ringkasanmu yang dipakai.`}
          </p>
          {plan.newCategories.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Kategori baru (masuk pos 10%): {plan.newCategories.join(', ')}
            </p>
          )}
          <ul className="max-h-72 space-y-1 overflow-y-auto text-sm">
            {plan.days.map((d) => (
              <li key={d.date} className="flex justify-between gap-3">
                <span className={cn('capitalize', d.status !== 'baru' && 'text-muted-foreground')}>
                  {dayLabel(d.date)}
                  {d.status !== 'baru' && ' · sudah ada'}
                  {d.status === 'baru' && !d.matches && ' · dicek'}
                </span>
                <span className="tabular-nums">
                  {formatRupiah(d.summaryTotal ?? d.parsedTotal)}
                </span>
              </li>
            ))}
          </ul>
          <Button
            className="w-full"
            disabled={busy || fresh.length === 0}
            onClick={() =>
              void run(async () => {
                const result = await applyDocsImport(plan.days)
                setPlan(await planDocsImport(plan.days))
                return `${result.imported} hari diimpor, ${result.skipped} dilewati.`
              })
            }
          >
            Impor {fresh.length} hari
          </Button>
        </div>
      )}
      {message && (
        <p className="text-xs text-primary" aria-live="polite">
          {message}
        </p>
      )}
    </StepCard>
  )
}

function SheetImport() {
  const [data, setData] = useState<TabunganImport | null>(null)
  const [plan, setPlan] = useState<TabunganPlan | null>(null)
  const { busy, message, run } = useRun()

  const load = async (file: File | undefined) => {
    if (!file) return
    const parsed = parseTabunganCsv(await file.text())
    setData(parsed)
    setPlan(await planTabunganImport(parsed))
  }

  return (
    <StepCard
      icon={Sheet}
      title="Kalkulator Tabungan"
      description="Di sheet Tabungan: File › Download › CSV"
    >
      <Input type="file" accept=".csv,text/csv" onChange={(e) => void load(e.target.files?.[0])} />
      {data && plan && (
        <div className="space-y-3 text-sm">
          <ul className="space-y-1">
            <li>Bulan: {data.month ? monthLabel(data.month) : '-'}</li>
            <li>
              Budget: {data.total_budget !== null ? formatRupiah(data.total_budget) : '-'} · pos{' '}
              {data.pos_a_pct}/{data.pos_b_pct}/{data.pos_c_pct} · overload {data.overload_pct}%
            </li>
            <li>
              Rencana pembayaran: {plan.plannedNew} baru, {plan.plannedUpdated} diperbarui
            </li>
            <li>
              Kategori 40% baru:{' '}
              {plan.categoriesNew.length ? plan.categoriesNew.join(', ') : 'tidak ada'}
            </li>
            <li>
              Rekening:{' '}
              {data.banks.map((b) => `${b.name} ${formatRupiah(b.balance)}`).join(', ') || '-'}
            </li>
          </ul>
          {data.warnings.length > 0 && (
            <p className="text-xs text-destructive">{data.warnings.join(' ')}</p>
          )}
          <Button
            className="w-full"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await applyTabunganImport(data)
                setPlan(await planTabunganImport(data))
                return 'Data sheet tersimpan.'
              })
            }
          >
            Impor data sheet
          </Button>
        </div>
      )}
      {message && (
        <p className="text-xs text-primary" aria-live="polite">
          {message}
        </p>
      )}
    </StepCard>
  )
}

export default function ImporPage() {
  return (
    <ModulePageLayout title="Impor data lama" back="/lainnya" backMobileOnly className="max-w-xl">
      <p className="text-sm text-muted-foreground">
        File dibaca di perangkat ini saja. Cek pratinjaunya dulu; impor ulang aman karena hari yang
        sudah ada dilewati.
      </p>
      <SheetImport />
      <DocsImport />
    </ModulePageLayout>
  )
}
