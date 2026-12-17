import { CheckCircle2, Download, Share, SquarePlus } from 'lucide-react'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { isIos, promptInstall, usePwa } from './pwa'

export default function PasangPage() {
  const { installed, canInstall, online } = usePwa()

  return (
    <ModulePageLayout title="Pasang aplikasi" back="/lainnya" backMobileOnly className="max-w-xl">
      <Card className="space-y-3 p-4">
        {installed ? (
          <p className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-primary" aria-hidden />
            Rutin sudah terpasang di perangkat ini.
          </p>
        ) : canInstall ? (
          <>
            <p className="text-sm text-muted-foreground">
              Pasang Rutin supaya terbuka seperti aplikasi biasa, langsung dari layar utama, dan
              tetap jalan tanpa internet.
            </p>
            <Button onClick={() => void promptInstall()}>
              <Download aria-hidden />
              Pasang Rutin
            </Button>
          </>
        ) : isIos() ? (
          <>
            <p className="text-sm text-muted-foreground">Di iPhone/iPad, pasang lewat Safari:</p>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              <li>
                Ketuk <Share className="inline size-4 align-text-bottom" aria-label="Bagikan" />{' '}
                Bagikan di bar bawah Safari.
              </li>
              <li>
                Pilih <SquarePlus className="inline size-4 align-text-bottom" aria-hidden /> Tambah
                ke Layar Utama.
              </li>
              <li>Ketuk Tambah.</li>
            </ol>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Buka menu browser (Chrome atau Edge), lalu pilih Pasang aplikasi atau Tambahkan ke layar
            utama. Kalau tidak ada, buka Rutin lewat Chrome atau Edge.
          </p>
        )}
      </Card>
      <Card className="space-y-1 p-4 text-sm">
        <h2 className="font-semibold">Status</h2>
        <p className="text-muted-foreground">
          {online ? 'Online.' : 'Offline.'} Data jurnal selalu disimpan di perangkat dulu, lalu
          disinkron saat online.
        </p>
      </Card>
    </ModulePageLayout>
  )
}
