import type { Accent, Theme } from './types'

/** Sama dengan kunci di script inline index.html. */
export const THEME_CACHE_KEY = 'rutin:theme'

/** Pasang class="dark" dan data-accent di <html>, lalu cache untuk load berikutnya. */
export function applyTheme(theme: Theme, accent: Accent) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.dataset.accent = accent
  try {
    localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({ theme, accent }))
  } catch {
    // localStorage bisa diblokir (mode privat); tema tetap jalan dari Dexie
  }
}
