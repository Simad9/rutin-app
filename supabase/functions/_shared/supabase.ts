// Klien admin + otorisasi untuk semua Edge Function Rutin.
// Kunci secret menembus RLS: hanya dipakai di server, tidak pernah dikirim ke app.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (keys) return JSON.parse(keys)['default']
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
}

export const admin: SupabaseClient = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

export type Caller = { kind: 'cron' } | { kind: 'user'; userId: string }

/**
 * Dua jenis pemanggil:
 * - pg_cron: header `x-cron-secret` sama dengan secret CRON_SECRET.
 * - app: header `Authorization: Bearer <JWT sesi user>` (supabase.functions.invoke).
 * Selain itu ditolak (null).
 */
export async function authorize(req: Request): Promise<Caller | null> {
  const cronSecret = Deno.env.get('CRON_SECRET')
  const given = req.headers.get('x-cron-secret')
  if (cronSecret && given && timingSafeEqual(given, cronSecret)) return { kind: 'cron' }

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return null
  return { kind: 'user', userId: data.user.id }
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export type Integration = 'sheets' | 'backup' | 'notion'

/** User yang integrasinya aktif (tabel integration_owners, diisi lewat SQL Editor). */
export async function ownersFor(integration: Integration): Promise<string[]> {
  const { data, error } = await admin
    .from('integration_owners')
    .select('user_id')
    .eq(integration, true)
  if (error) throw error
  return (data ?? []).map((r) => r.user_id as string)
}

/** Catat hasil job. Jangan pernah masukkan teks jurnal atau nominal ke detail. */
export async function logJob(
  job: string,
  userId: string | null,
  status: 'ok' | 'error' | 'skipped',
  detail?: string,
) {
  await admin
    .from('job_logs')
    .insert({ job, user_id: userId, status, detail: detail?.slice(0, 500) ?? null })
}

export async function getLastSeen(userId: string, job: string): Promise<string> {
  const { data } = await admin
    .from('sync_state')
    .select('last_seen')
    .eq('user_id', userId)
    .eq('job', job)
    .maybeSingle()
  return (data?.last_seen as string | undefined) ?? '1970-01-01T00:00:00Z'
}

export async function setLastSeen(userId: string, job: string, lastSeen: string) {
  const { error } = await admin
    .from('sync_state')
    .upsert({ user_id: userId, job, last_seen: lastSeen })
  if (error) throw error
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  })
}

/** CORS untuk panggilan dari app (supabase.functions.invoke). */
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}
