import { CloudAlert, CloudCheck, CloudOff, CloudSync } from 'lucide-react'
import { useSyncStatus, type SyncStatus } from '@/core/sync/status'

const LABEL: Record<SyncStatus, { text: string; Icon: typeof CloudCheck }> = {
  local: { text: 'Tersimpan di perangkat', Icon: CloudOff },
  syncing: { text: 'Menyinkron', Icon: CloudSync },
  synced: { text: 'Tersinkron', Icon: CloudCheck },
  error: { text: 'Gagal, coba lagi', Icon: CloudAlert },
}

export function SyncStatusBadge() {
  const status = useSyncStatus((s) => s.status)
  const { text, Icon } = LABEL[status]
  return (
    <span
      className="inline-flex items-center gap-1 text-xs text-muted-foreground"
      title={text}
      aria-live="polite"
    >
      <Icon className="size-4" aria-hidden />
      <span className="sr-only sm:not-sr-only">{text}</span>
    </span>
  )
}
