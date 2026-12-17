import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js'
import type { Database } from './database.types'

// Hanya dipakai di src/core/sync/. Jangan import dari UI atau modul.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const REMEMBER_KEY = 'rutin:remember-me'

/** "Ingat saya": true = sesi disimpan permanen, false = hilang saat browser ditutup. */
export function setRememberMe(remember: boolean) {
  localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0')
}

export function getRememberMe(): boolean {
  return localStorage.getItem(REMEMBER_KEY) !== '0'
}

/** Sesi di localStorage (ingat saya) atau sessionStorage (sampai browser ditutup). */
const sessionStore: SupportedStorage = {
  getItem: (key) => localStorage.getItem(key) ?? sessionStorage.getItem(key),
  setItem: (key, value) => {
    const [keep, drop] = getRememberMe()
      ? [localStorage, sessionStorage]
      : [sessionStorage, localStorage]
    keep.setItem(key, value)
    drop.removeItem(key)
  },
  removeItem: (key) => {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  },
}

/** Null kalau .env.local belum diisi: app tetap jalan penuh secara offline. */
export const supabase: SupabaseClient<Database> | null =
  url && anonKey
    ? createClient<Database>(url, anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, storage: sessionStore },
      })
    : null
