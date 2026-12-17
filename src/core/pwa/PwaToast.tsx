import { CloudOff, RefreshCw, WifiOff } from 'lucide-react'
import { type ReactNode, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { applyUpdate, usePwa } from './pwa'

/**
 * Notifikasi kecil di atas bottom nav: versi baru, siap offline, dan sedang offline.
 * Dipasang di luar router supaya tetap tampil di halaman masuk.
 */
export function PwaToast() {
  const { needRefresh, offlineReady, online, set } = usePwa()

  // "Siap offline" cukup info sekali, hilang sendiri
  useEffect(() => {
    if (!offlineReady) return
    const t = setTimeout(() => set({ offlineReady: false }), 4000)
    return () => clearTimeout(t)
  }, [offlineReady, set])

  let body: ReactNode = null
  if (needRefresh) {
    body = (
      <>
        <RefreshCw className="size-4 shrink-0" aria-hidden />
        <span className="flex-1">Versi baru tersedia.</span>
        <Button size="sm" variant="ghost" onClick={() => set({ needRefresh: false })}>
          Nanti
        </Button>
        <Button size="sm" onClick={applyUpdate}>
          Muat ulang
        </Button>
      </>
    )
  } else if (!online) {
    body = (
      <>
        <WifiOff className="size-4 shrink-0" aria-hidden />
        <span className="flex-1">Offline. Data tetap tersimpan di perangkat.</span>
      </>
    )
  } else if (offlineReady) {
    body = (
      <>
        <CloudOff className="size-4 shrink-0" aria-hidden />
        <span className="flex-1">Rutin siap dipakai tanpa internet.</span>
      </>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-6"
    >
      {body && (
        <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-md border bg-card px-4 py-2 text-sm text-card-foreground shadow-lg">
          {body}
        </div>
      )}
    </div>
  )
}
