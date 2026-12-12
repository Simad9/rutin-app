import type { Pos } from '../db'

export const DEFAULT_BUDGET = {
  total_budget: 4_000_000,
  pos_a_pct: 50,
  pos_b_pct: 40,
  pos_c_pct: 10,
  overload_pct: 15,
}

interface SeedCategory {
  name: string
  pos: Pos
  is_daily_meal?: boolean
  keywords: string[]
}

const SINGLE_B = [
  'parkir',
  'maxim',
  'tiket kereta',
  'tiket bus',
  'tap hp',
  'top up flazz',
  'top up dana',
  'top up gopay',
  'top up google',
  'service',
  'service motor',
  'bengkel',
  'shampo',
  'print',
  'fotocopy',
  'laundry',
  'minyak kemiri',
  'case hp',
]

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    name: 'makan',
    pos: 'A',
    is_daily_meal: true,
    keywords: [
      'makan',
      'makan siang',
      'makan malam',
      'sarapan',
      'warteg',
      'nasi padang',
      'ayam bakar',
      'kwetiau',
      'ketoprak',
      'sabana',
      'saban',
      'nitip makan',
    ],
  },
  {
    name: 'jajan',
    pos: 'A',
    keywords: ['jajan', 'molen', 'gorengan', 'snack', 'minum', 'kopi', 'es'],
  },
  {
    name: 'barang-barang',
    pos: 'A',
    keywords: [
      'barang',
      'alfamart',
      'indomaret',
      'minimarket',
      'odol',
      'sikat gigi',
      'sabun',
      'sabun cuci',
    ],
  },
  { name: 'sayur', pos: 'A', keywords: ['sayur'] },
  { name: 'obat', pos: 'B', keywords: ['obat', 'salep', 'vitamin'] },
  { name: 'barang kost', pos: 'B', keywords: ['barang kost', 'untuk kamar', 'stop kontak'] },
  { name: 'galon', pos: 'B', keywords: ['galon'] },
  { name: 'cukur', pos: 'B', keywords: ['cukur', 'potong rambut'] },
  { name: 'kuota', pos: 'B', keywords: ['kuota', 'pulsa'] },
  { name: 'bensin', pos: 'B', keywords: ['bensin', 'pertalite'] },
  { name: 'token listrik', pos: 'B', keywords: ['token listrik', 'listrik'] },
  ...SINGLE_B.map((name) => ({ name, pos: 'B' as const, keywords: [name] })),
  { name: 'grooming', pos: 'C', keywords: ['grooming'] },
  { name: 'claude', pos: 'C', keywords: ['claude'] },
]
