import { Check } from 'lucide-react'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/core/lib/utils'
import { updateSettings, useSettings } from './settings'
import type { Accent, Theme } from './types'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'dark', label: 'Gelap' },
  { value: 'light', label: 'Terang' },
]

const ACCENTS: { value: Accent; label: string }[] = [
  { value: 'green', label: 'Hijau' },
  { value: 'blue', label: 'Biru' },
  { value: 'orange', label: 'Oranye' },
]

export default function TampilanPage() {
  const settings = useSettings()

  return (
    <ModulePageLayout title="Tampilan" back="/lainnya" backMobileOnly className="max-w-xl">
      <Card className="space-y-3 p-4">
        <h2 className="font-semibold">Mode</h2>
        <div
          role="radiogroup"
          aria-label="Mode"
          className="inline-flex gap-1 rounded-md bg-muted p-1"
        >
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={settings.theme === t.value}
              onClick={() => void updateSettings({ theme: t.value })}
              className={cn(
                'min-h-9 rounded-sm px-4 text-sm transition-colors',
                settings.theme === t.value
                  ? 'bg-background text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="font-semibold">Warna aksen</h2>
        <div role="radiogroup" aria-label="Warna aksen" className="flex gap-3">
          {ACCENTS.map((a) => {
            const selected = settings.accent_color === a.value
            return (
              <button
                key={a.value}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={a.label}
                data-accent={a.value}
                onClick={() => void updateSettings({ accent_color: a.value })}
                className={cn(
                  'inline-flex size-11 items-center justify-center rounded-full border-2 border-transparent',
                  selected && 'border-foreground',
                )}
              >
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  {selected && <Check className="size-4" aria-hidden />}
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-xs text-muted-foreground">{ACCENTS.map((a) => a.label).join(' · ')}</p>
      </Card>

      <section className="space-y-3" aria-label="Pratinjau">
        <p className="text-xs text-muted-foreground">Pratinjau</p>
        <Card className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-medium">Makan & penting</h3>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs">50%</span>
          </div>
          <Progress value={56} max={100} />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Terpakai Rp 1.124.500</span>
            <span className="font-medium">Sisa Rp 875.500</span>
          </div>
        </Card>
        <div className="flex items-center gap-2">
          <Chip tabIndex={-1}>
            makan <span className="font-semibold text-primary">32</span>
          </Chip>
          <Button size="sm" tabIndex={-1}>
            Simpan
          </Button>
        </div>
      </section>
      <p className="text-xs text-muted-foreground">
        Pilihan disimpan di perangkat dan dipakai sebelum aplikasi tampil, jadi tidak berkedip.
      </p>
    </ModulePageLayout>
  )
}
