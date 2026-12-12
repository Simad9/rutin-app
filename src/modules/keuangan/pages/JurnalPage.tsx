import { useLiveQuery } from 'dexie-react-hooks'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { todayKey } from '@/core/lib/format'
import { journalEntries } from '../db'

// Kerangka: halaman jurnal hari ini. Editor tulis bebas menyusul.
export default function JurnalPage() {
  const today = todayKey()
  const entry = useLiveQuery(() => journalEntries().where('date').equals(today).first(), [today])

  return (
    <ModulePageLayout title="Jurnal hari ini">
      <p className="text-muted-foreground">
        {entry ? 'Jurnal hari ini sudah ada.' : 'Belum ada jurnal hari ini.'}
      </p>
    </ModulePageLayout>
  )
}
