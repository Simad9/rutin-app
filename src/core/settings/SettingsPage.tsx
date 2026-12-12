import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, Download, ExternalLink, Sheet } from 'lucide-react'
import { Link } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card, IconBox } from '@/components/ui/card'
import { exportCsv, exportJson } from '@/core/backup/backup'
import { db } from '@/core/db'
import { clearErrorLogs } from '@/core/errors/errorLog'
import { formatDateTime } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import { useSyncStatus } from '@/core/sync/status'
import { syncNow } from '@/core/sync/sync'
import { useSettings } from './settings'

const STATUS_TEXT = {
  local: 'Belum tersinkron, data aman di perangkat',
  syncing: 'Sedang menyinkron…',
  synced: 'Tersinkron otomatis',
  error: 'Sinkron gagal, akan dicoba lagi',
} as const

function ServiceCard({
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

function OpenLink({ url, fallback }: { url: string | undefined; fallback: string }) {
  if (!url) {
    return (
      <Button asChild variant="outline">
        <Link to="/lainnya/tautan">{fallback}</Link>
      </Button>
    )
  }
  return (
    <Button asChild variant="outline">
      <a href={url} target="_blank" rel="noopener noreferrer">
        Buka <ExternalLink className="size-4" aria-hidden />
      </a>
    </Button>
  )
}

export default function SettingsPage() {
  const { status, lastSyncedAt } = useSyncStatus()
  const { links } = useSettings()
  const sheetsUrl = links.find((l) => l.kind === 'sheets')?.url
  const notionUrl = links.find((l) => l.kind === 'notion')?.url
  const errors = useLiveQuery(() => db.error_logs.orderBy('id').reverse().limit(50).toArray(), [])

  return (
    <ModulePageLayout title="Sinkron & backup" back="/lainnya" backMobileOnly className="max-w-xl">
      <ServiceCard
        icon={Sheet}
        title="Google Sheets"
        description="Kalkulator Tabungan · tab Data App"
      >
        <p
          className={cn('text-xs', status === 'error' ? 'text-destructive' : 'text-primary')}
          aria-live="polite"
        >
          {STATUS_TEXT[status]}
          {lastSyncedAt && ` · terakhir ${formatDateTime(lastSyncedAt)}`}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            variant="secondary"
            disabled={status === 'syncing'}
            onClick={() => void syncNow()}
          >
            Sinkron sekarang
          </Button>
          <OpenLink url={sheetsUrl} fallback="Tambah tautan spreadsheet" />
        </div>
      </ServiceCard>

      <ServiceCard
        icon={BookOpen}
        title="Rekap Notion"
        description="Dibuat otomatis tiap tanggal 1"
      >
        <p className="rounded-sm bg-muted px-3 py-2 text-xs text-muted-foreground">
          Halaman rekap bulan lalu dibuat di Notion setelah data tersinkron.
        </p>
        <OpenLink url={notionUrl} fallback="Tambah tautan Notion" />
      </ServiceCard>

      <ServiceCard
        icon={Download}
        title="Backup & ekspor"
        description="Otomatis tiap minggu ke Google Drive"
      >
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => void exportJson()}>
            Ekspor JSON
          </Button>
          <Button variant="secondary" onClick={() => void exportCsv()}>
            Ekspor CSV
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Data tanpa akun bisa hilang jika data browser dihapus. Ekspor rutin untuk berjaga-jaga.
        </p>
      </ServiceCard>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Catatan error</h2>
        {!errors?.length ? (
          <p className="text-sm text-muted-foreground">Belum ada error.</p>
        ) : (
          <>
            <ul className="space-y-2 text-sm">
              {errors.map((e) => (
                <li key={e.id}>
                  <details>
                    <summary className="cursor-pointer">
                      <span className="text-muted-foreground">
                        {formatDateTime(e.at)} · {e.source}
                      </span>{' '}
                      {e.message}
                    </summary>
                    {e.stack && (
                      <pre className="mt-1 overflow-x-auto text-xs text-muted-foreground">
                        {e.stack}
                      </pre>
                    )}
                  </details>
                </li>
              ))}
            </ul>
            <Button variant="outline" onClick={() => void clearErrorLogs()}>
              Hapus catatan error
            </Button>
          </>
        )}
      </section>
    </ModulePageLayout>
  )
}
