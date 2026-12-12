// Klien kecil Notion API. Token hanya di Supabase secrets (NOTION_TOKEN).
const NOTION_VERSION = '2022-06-28'

export type Block = Record<string, unknown>

export async function notion<T = Record<string, unknown>>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const token = Deno.env.get('NOTION_TOKEN')
  if (!token) throw new Error('NOTION_TOKEN belum diisi')
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://api.notion.com/v1/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Notion-Version': NOTION_VERSION,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    // Batas Notion sekitar 3 permintaan/detik: tunggu lalu coba lagi.
    if (res.status === 429 && attempt < 3) {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)))
      continue
    }
    const data = await res.json()
    if (!res.ok) throw new Error(`Notion ${res.status}: ${data.code ?? ''} ${data.message ?? ''}`)
    return data as T
  }
}

/** Semua anak langsung dari sebuah blok/halaman. */
export async function listChildren(blockId: string): Promise<Block[]> {
  const all: Block[] = []
  let cursor: string | undefined
  do {
    const q = cursor ? `?page_size=100&start_cursor=${cursor}` : '?page_size=100'
    const res = await notion<{ results: Block[]; has_more: boolean; next_cursor: string | null }>(
      'GET',
      `blocks/${blockId}/children${q}`,
    )
    all.push(...res.results)
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
  } while (cursor)
  return all
}

export function text(content: string, bold = false) {
  return { type: 'text', text: { content }, annotations: { bold } }
}

/** Teks polos dari rich_text sebuah blok (paragraph, toggle, heading). */
export function plainText(block: Block): string {
  const type = block.type as string
  const rich = ((block[type] as { rich_text?: { plain_text: string }[] })?.rich_text ?? [])
  return rich.map((r) => r.plain_text).join('')
}
