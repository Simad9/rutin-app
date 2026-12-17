import { registerSW } from 'virtual:pwa-register'
import { create } from 'zustand'

/** Event `beforeinstallprompt` (Chrome/Edge/Android). Belum ada di lib.dom TypeScript. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface PwaState {
  /** Ada versi baru yang sudah diunduh service worker, menunggu dimuat ulang. */
  needRefresh: boolean
  /** Aset app sudah tersimpan, app bisa dibuka tanpa internet. Muncul sekali. */
  offlineReady: boolean
  online: boolean
  /** App sedang dibuka sebagai aplikasi terpasang (bukan tab browser). */
  installed: boolean
  /** Browser mengizinkan tombol "Pasang" (Chrome/Edge/Android). */
  canInstall: boolean
  set: (patch: Partial<Omit<PwaState, 'set'>>) => void
}

export const usePwa = create<PwaState>((set) => ({
  needRefresh: false,
  offlineReady: false,
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  installed: false,
  canInstall: false,
  set: (patch) => set(patch),
}))

let deferredPrompt: BeforeInstallPromptEvent | null = null
let updateSW: ((reload?: boolean) => Promise<void>) | null = null

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // Safari iOS
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** iPhone/iPad tidak punya tombol pasang otomatis: harus lewat Bagikan > Tambah ke Layar Utama. */
export function isIos() {
  const ua = navigator.userAgent
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

/** Daftarkan service worker dan pantau status install/online. Panggil sekali di main.tsx. */
export function initPwa() {
  const { set } = usePwa.getState()
  set({ installed: isStandalone() })

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh: () => set({ needRefresh: true }),
    onOfflineReady: () => set({ offlineReady: true }),
    onRegisteredSW(_url, registration) {
      // Cek versi baru tiap jam untuk app yang dibiarkan terbuka lama
      if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000)
    },
  })

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    set({ canInstall: true })
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    set({ canInstall: false, installed: true })
  })
  window.addEventListener('online', () => set({ online: true }))
  window.addEventListener('offline', () => set({ online: false }))
}

/** Tampilkan dialog pasang bawaan browser. Mengembalikan true kalau pengguna setuju. */
export async function promptInstall() {
  if (!deferredPrompt) return false
  await deferredPrompt.prompt()
  const { outcome } = await deferredPrompt.userChoice
  deferredPrompt = null
  usePwa.getState().set({ canInstall: false })
  return outcome === 'accepted'
}

/** Aktifkan service worker baru lalu muat ulang halaman. */
export function applyUpdate() {
  void updateSW?.(true)
}
