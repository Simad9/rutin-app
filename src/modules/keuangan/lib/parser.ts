import { z } from 'zod'

// Parser jurnal bebas -> ringkasan per kategori (PRD 5.2).
// Kerangka: belum diimplementasi. Tulis test dulu di parser.test.ts.

export const parsedItemSchema = z.object({
  category: z.string().min(1),
  amount: z.number().int().nonnegative(), // rupiah
  source_text: z.string(),
})

export type ParsedItem = z.infer<typeof parsedItemSchema>

export interface KeywordMap {
  /** nama kategori -> kata kunci */
  [category: string]: string[]
}

export function parseJournal(_text: string, _keywords: KeywordMap): ParsedItem[] {
  // TODO: implementasi sesuai PRD Lampiran A
  return []
}
