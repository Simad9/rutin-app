import { ChevronRight, ShieldCheck, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router'
import { Card, IconBox } from '@/components/ui/card'
import { formatRupiah } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { BankSummary } from '../lib/budget'

export function BankCard({ data, className }: { data: BankSummary; className?: string }) {
  const safe = data.cut >= 0
  const Icon = safe ? ShieldCheck : ShieldAlert
  return (
    <Link to="/lainnya/keuangan/saldo-bank" className={cn('block rounded-md', className)}>
      <Card className="flex items-center gap-3 p-4 hover:bg-muted/40">
        <IconBox>
          <Icon />
        </IconBox>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Uang di bank</p>
          <p className="tabular text-lg font-medium">{formatRupiah(data.totalMoney)}</p>
          <p className={cn('tabular text-xs', safe ? 'text-primary' : 'text-warning')}>
            Potong uang {formatRupiah(data.cut)} · {safe ? 'aman' : 'minus'}
          </p>
        </div>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </Card>
    </Link>
  )
}
