import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo } from 'react'
import { db, saveRow } from '@/core/db'
import { applyTheme } from './theme'
import { DEFAULT_SETTINGS, SETTINGS_ID, type AppSettings, type QuickLink } from './types'

/** Baca pengaturan (live). Mengembalikan default bila belum pernah disimpan. */
export function useSettings(): Omit<AppSettings, 'id' | 'user_id' | 'updated_at' | 'deleted'> {
  const row = useLiveQuery(() => db.settings.get(SETTINGS_ID), [])
  return useMemo(() => (row ? { ...DEFAULT_SETTINGS, ...row } : DEFAULT_SETTINGS), [row])
}

export async function updateSettings(patch: Partial<Omit<AppSettings, 'id'>>) {
  const current = (await db.settings.get(SETTINGS_ID)) ?? { ...DEFAULT_SETTINGS, id: SETTINGS_ID }
  await saveRow<AppSettings>('settings', { ...current, ...patch, id: SETTINGS_ID })
}

/** Terapkan tema & aksen dari Dexie ke <html>. Dipasang sekali di AppShell. */
export function useApplyTheme() {
  const { theme, accent_color } = useSettings()
  useEffect(() => applyTheme(theme, accent_color), [theme, accent_color])
}

export function isSafeLink(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

async function currentLinks(): Promise<QuickLink[]> {
  return (await db.settings.get(SETTINGS_ID))?.links ?? []
}

export async function saveLink(link: Omit<QuickLink, 'id'> & { id?: string }) {
  if (!isSafeLink(link.url)) throw new Error('Tautan harus diawali https://')
  const links = await currentLinks()
  const next: QuickLink = { ...link, id: link.id ?? crypto.randomUUID() }
  const exists = links.some((l) => l.id === next.id)
  await updateSettings({
    links: exists ? links.map((l) => (l.id === next.id ? next : l)) : [...links, next],
  })
}

export async function removeLink(id: string) {
  await updateSettings({ links: (await currentLinks()).filter((l) => l.id !== id) })
}
