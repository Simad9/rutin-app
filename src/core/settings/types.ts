import { z } from 'zod'
import type { SyncedRow } from '@/core/db/types'

export const themeSchema = z.enum(['dark', 'light'])
export const accentSchema = z.enum(['green', 'blue', 'orange'])

export type Theme = z.infer<typeof themeSchema>
export type Accent = z.infer<typeof accentSchema>

/** Satu baris per user. id tetap SETTINGS_ID. */
export interface AppSettings extends SyncedRow {
  theme: Theme
  accent_color: Accent
  /** id modul yang aktif. Kosong = semua modul terdaftar aktif. */
  enabled_modules: string[]
  sheets_sync_url: string | null
}

export const SETTINGS_ID = 'app'

export const DEFAULT_SETTINGS: Omit<AppSettings, keyof SyncedRow> = {
  theme: 'dark',
  accent_color: 'green',
  enabled_modules: [],
  sheets_sync_url: null,
}
