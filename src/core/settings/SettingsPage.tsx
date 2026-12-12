import { Button } from '@/components/ui/button'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { exportJson } from '@/core/backup/backup'
import { syncNow } from '@/core/sync/sync'
import { updateSettings, useSettings } from './settings'
import type { Accent } from './types'

const ACCENTS: { value: Accent; label: string }[] = [
  { value: 'green', label: 'Hijau' },
  { value: 'blue', label: 'Biru' },
  { value: 'orange', label: 'Oranye' },
]

// Kerangka halaman Pengaturan. Detail UI menyusul sesuai desain.
export default function SettingsPage() {
  const settings = useSettings()

  return (
    <ModulePageLayout title="Pengaturan">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Tampilan</h2>
        <div className="flex gap-2">
          <Button
            variant={settings.theme === 'dark' ? 'default' : 'outline'}
            onClick={() => updateSettings({ theme: 'dark' })}
          >
            Gelap
          </Button>
          <Button
            variant={settings.theme === 'light' ? 'default' : 'outline'}
            onClick={() => updateSettings({ theme: 'light' })}
          >
            Terang
          </Button>
        </div>
        <div className="flex gap-2">
          {ACCENTS.map((a) => (
            <Button
              key={a.value}
              variant={settings.accent_color === a.value ? 'default' : 'outline'}
              onClick={() => updateSettings({ accent_color: a.value })}
            >
              {a.label}
            </Button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Data</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void syncNow()}>
            Sinkron sekarang
          </Button>
          <Button variant="outline" onClick={() => void exportJson()}>
            Ekspor JSON
          </Button>
        </div>
      </section>
    </ModulePageLayout>
  )
}
