import {
  Archive,
  FileInput,
  Landmark,
  ListChecks,
  PencilLine,
  PieChart,
  Tag,
  Wallet,
} from 'lucide-react'
import { defineModule } from '@/core/module'
import { keuanganTables, type KeuanganTable } from './db'
import { startKeuangan } from './lib/actions'

export default defineModule({
  id: 'keuangan',
  name: 'Keuangan',
  icon: Wallet,
  tagline: 'Jurnal pengeluaran',
  nav: [
    { path: '', label: 'Jurnal', icon: PencilLine },
    { path: 'pembagian', label: 'Pembagian', icon: PieChart },
    { path: 'rencana', label: 'Estimasi', icon: ListChecks },
  ],
  more: [
    {
      path: 'saldo-bank',
      label: 'Saldo bank',
      description: 'Rekening dan uang psikologi',
      icon: Landmark,
      lazy: async () => ({ Component: (await import('./pages/SaldoBankPage')).default }),
    },
    {
      path: 'kategori',
      label: 'Kategori & kata kunci',
      description: 'Atur tebakan ringkasan',
      icon: Tag,
      lazy: async () => ({ Component: (await import('./pages/KategoriPage')).default }),
    },
    {
      path: 'arsip',
      label: 'Arsip bulan',
      description: 'Bulan-bulan sebelumnya',
      icon: Archive,
      lazy: async () => ({ Component: (await import('./pages/ArsipPage')).default }),
    },
    {
      path: 'impor',
      label: 'Impor data lama',
      description: 'Dari Docs & Kalkulator Tabungan',
      icon: FileInput,
      lazy: async () => ({ Component: (await import('./pages/ImporPage')).default }),
      section: 'data',
    },
  ],
  onStart: startKeuangan,
  routes: [
    {
      index: true,
      lazy: async () => ({ Component: (await import('./pages/JurnalPage')).default }),
    },
    {
      path: 'jurnal',
      lazy: async () => ({ Component: (await import('./pages/DaftarJurnalPage')).default }),
    },
    {
      path: 'jurnal/:date',
      lazy: async () => ({ Component: (await import('./pages/JurnalPage')).default }),
    },
    {
      path: 'pembagian',
      lazy: async () => ({ Component: (await import('./pages/PembagianPage')).default }),
    },
    {
      path: 'pembagian/:pos',
      lazy: async () => ({ Component: (await import('./pages/DetailPosPage')).default }),
    },
    {
      path: 'rencana',
      lazy: async () => ({ Component: (await import('./pages/RencanaPage')).default }),
    },
  ],
  tables: keuanganTables,
  syncedTables: Object.keys(keuanganTables) as KeuanganTable[],
})
