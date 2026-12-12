import type { ModuleManifest } from '@/core/module'
import keuangan from '@/modules/keuangan/module'

/** Daftar semua modul. Tambah modul baru: import manifest-nya di sini. */
export const modules: ModuleManifest[] = [keuangan]
