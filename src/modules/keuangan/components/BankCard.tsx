import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { formatRupiah, formatRupiahCents } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { BankSummary } from '../lib/budget'

/** Baris hitungan "a − b = hasil" supaya mudah dibaca seperti di spreadsheet. */
export function MinusEquation({
  from,
  minus,
  className,
}: {
  from: number
  minus: number
  className?: string
}) {
  const result = Math.round((from - minus) * 100) / 100
  return (
    <span className={cn('tabular block text-sm text-muted-foreground', className)}>
      {formatRupiahCents(from)} − {formatRupiahCents(minus)} ={' '}
      <span className={cn('font-semibold', result < 0 ? 'text-warning' : 'text-foreground')}>
        {formatRupiahCents(result)}
      </span>
    </span>
  )
}

/** Rupiah tanpa ",00" kalau angkanya bulat, supaya kartu ringkas tidak penuh angka. */
function formatShort(amount: number): string {
  return Number.isInteger(amount) ? formatRupiah(amount) : formatRupiahCents(amount)
}

/** Baris ringkas "−Rp 10.000 = Rp 790.000": potongan di kiri, sisa saldo di kanan. */
function DeductionRow({ from, minus }: { from: number; minus: number }) {
  const result = Math.round((from - minus) * 100) / 100
  return (
    <div className="tabular flex items-baseline justify-between gap-3 text-sm">
      <span className="text-muted-foreground">−{formatShort(minus)}</span>
      <span
        className={cn(
          'whitespace-nowrap font-semibold',
          result < 0 ? 'text-warning' : 'text-foreground',
        )}
      >
        = {formatShort(result)}
      </span>
    </div>
  )
}

export function BankCard({ data, className }: { data: BankSummary; className?: string }) {
  return (
    <Link to="/lainnya/keuangan/saldo-bank" className={cn('block rounded-md', className)}>
      <Card className="flex h-full flex-col gap-3 p-4 hover:bg-muted/40">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Uang di bank</span>
          <ChevronRight className="size-4" aria-hidden />
        </div>
        <p className="tabular text-3xl font-semibold">{formatShort(data.totalMoney)}</p>
        {data.adminFees > 0 && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Admin</p>
            <DeductionRow from={data.totalMoney} minus={data.adminFees} />
          </div>
        )}
        {data.reserves.length > 0 && (
          <div className="space-y-1 border-t pt-3">
            <p className="text-xs text-muted-foreground">Uang psikologi</p>
            {data.reserves.map((r) => (
              <DeductionRow key={r.amount} from={data.afterAdmin} minus={r.amount} />
            ))}
          </div>
        )}
      </Card>
    </Link>
  )
}
