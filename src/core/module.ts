import type { LucideIcon } from 'lucide-react'
import type { RouteObject } from 'react-router'
import type { TableSchema } from '@/core/db/types'

export interface ModuleNavItem {
  path: string
  label: string
  icon: LucideIcon
}

export interface ModuleMoreItem {
  path: string
  label: string
  description: string
  icon: LucideIcon
  lazy: NonNullable<RouteObject['lazy']>
}

/**
 * Manifest modul kebiasaan. Setiap modul di src/modules/<nama>/module.ts
 * mengekspor satu manifest, lalu didaftarkan di src/app/modules.ts.
 */
export interface ModuleManifest {
  /** Slug unik, juga dipakai sebagai prefix route: /<id> */
  id: string
  /** Nama tampil di navigasi (Bahasa Indonesia). */
  name: string
  icon: LucideIcon
  tagline: string
  nav: ModuleNavItem[]
  more: ModuleMoreItem[]
  onStart?: () => Promise<void>
  /** Route relatif terhadap /<id>. Pakai `lazy` supaya halaman di-load saat dibuka. */
  routes: RouteObject[]
  /** Skema Dexie milik modul (nama tabel -> index). */
  tables: TableSchema
  /** Tabel yang ikut sinkron ke Supabase dan backup. Nama sama dengan tabel di Postgres. */
  syncedTables: string[]
}

export function defineModule(manifest: ModuleManifest): ModuleManifest {
  return manifest
}
