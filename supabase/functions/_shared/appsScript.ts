// Kirim perintah ke Google Apps Script Web App (Kalkulator Tabungan).
// URL dan token hanya ada di Supabase secrets: APPS_SCRIPT_URL, APPS_SCRIPT_TOKEN.

export async function callAppsScript<T = { ok: boolean }>(
  action: string,
  payload: Record<string, unknown>,
): Promise<T> {
  const url = Deno.env.get('APPS_SCRIPT_URL')
  const token = Deno.env.get('APPS_SCRIPT_TOKEN')
  if (!url || !token) throw new Error('APPS_SCRIPT_URL / APPS_SCRIPT_TOKEN belum diisi')

  // Apps Script menjawab POST dengan redirect 302; fetch mengikutinya otomatis.
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, token, ...payload }),
  })
  const text = await res.text()
  let body: { ok?: boolean; error?: string }
  try {
    body = JSON.parse(text)
  } catch {
    throw new Error(`Apps Script tidak menjawab JSON (HTTP ${res.status})`)
  }
  if (!res.ok || !body.ok) throw new Error(`Apps Script: ${body.error ?? `HTTP ${res.status}`}`)
  return body as T
}
