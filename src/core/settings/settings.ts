import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db, saveRow } from '@/core/db'
import { applyTheme } from './theme'
import { DEFAULT_SETTINGS, SETTINGS_ID, type AppSettings } from './types'

/** Baca pengaturan (live). Mengembalikan default bila belum pernah disimpan. */
export function useSettings(): Omit<AppSettings, 'id' | 'user_id' | 'updated_at' | 'deleted'> {
  const row = useLiveQuery(() => db.settings.get(SETTINGS_ID), [])
  return row ?? DEFAULT_SETTINGS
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
