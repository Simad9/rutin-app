import { Wallet } from 'lucide-react'
import { defineModule } from '@/core/module'
import { keuanganTables, type KeuanganTable } from './db'

export default defineModule({
  id: 'keuangan',
  name: 'Keuangan',
  icon: Wallet,
  routes: [
    {
      index: true,
      lazy: async () => ({ Component: (await import('./pages/JurnalPage')).default }),
    },
    {
      path: 'pembagian',
      lazy: async () => ({ Component: (await import('./pages/PembagianPage')).default }),
    },
    {
      path: 'kategori',
      lazy: async () => ({ Component: (await import('./pages/KategoriPage')).default }),
    },
  ],
  tables: keuanganTables,
  syncedTables: Object.keys(keuanganTables) as KeuanganTable[],
})
