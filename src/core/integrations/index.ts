import { invokeEdgeFunction } from '@/core/sync/sync'

// Pemicu Edge Function dari app. Logika & token ada di supabase/functions/.

/** Kirim total per kategori ke Google Sheets (Edge Function `sync-sheet`). */
export function triggerSheetSync(month: string) {
  return invokeEdgeFunction<{ ok: boolean }>('sync-sheet', { month })
}

/** Buat/perbarui rekap bulanan di Notion (Edge Function `notion-monthly-recap`). */
export function triggerNotionRecap(month: string) {
  return invokeEdgeFunction<{ ok: boolean; notion_page_id?: string }>('notion-monthly-recap', {
    month,
  })
}
