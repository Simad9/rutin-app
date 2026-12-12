import type { ModuleManifest } from '@/core/module'
import { useSettings } from '@/core/settings/settings'
import keuangan from '@/modules/keuangan/module'

/** Daftar semua modul. Tambah modul baru: import manifest-nya di sini. */
export const modules: ModuleManifest[] = [keuangan]

export function useActiveModules(): ModuleManifest[] {
  const { enabled_modules } = useSettings()
  return enabled_modules.length ? modules.filter((m) => enabled_modules.includes(m.id)) : modules
}
