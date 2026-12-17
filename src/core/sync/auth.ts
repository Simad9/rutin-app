/**
 * Login akun: email + kata sandi, atau Google. Satu akun = data sama di semua perangkat.
 * Hanya file di src/core/sync/ yang boleh memanggil Supabase.
 */
import type { User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { db, syncedTableNames } from '@/core/db'
import { logError } from '@/core/errors/errorLog'
import { getRememberMe, setRememberMe, supabase } from './supabase'
import { syncNow } from './sync'

export { getRememberMe, setRememberMe }

/** Pemilik data lokal saat ini. Beda dengan akun yang login = data lokal diganti. */
export const ACCOUNT_KEY = 'accountUserId'

interface AuthState {
  /** false sampai sesi dari penyimpanan browser selesai dibaca. */
  ready: boolean
  email: string | null
  /** Nama tampil: dari form Daftar, atau nama akun Google. */
  name: string | null
  userId: string | null
}

/** Nama tampil: isian saat daftar, nama dari Google, atau bagian depan email. */
function displayName(user: User): string {
  const meta = user.user_metadata as { full_name?: unknown; name?: unknown }
  for (const v of [meta.full_name, meta.name]) {
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  return user.email?.split('@')[0] ?? 'Pengguna'
}

/** false kalau .env.local belum diisi: app jalan offline tanpa login. */
export const authEnabled = !!supabase

export const useAuth = create<AuthState>(() => ({
  ready: false,
  email: null,
  name: null,
  userId: null,
}))

if (supabase) {
  supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user
    // Akun tamu lama (anonim) dianggap belum login.
    const signedIn = !!user && !user.is_anonymous
    useAuth.setState({
      ready: true,
      name: signedIn ? displayName(user) : null,
      email: signedIn ? (user.email ?? null) : null,
      userId: signedIn ? user.id : null,
    })
    // Jangan panggil Supabase/await di dalam callback ini: bisa macet. Tunda.
    if (signedIn) window.setTimeout(() => void adoptAccount(user.id), 0)
  })
} else {
  useAuth.setState({ ready: true })
}

function client() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi (.env.local)')
  return supabase
}

/** Kirim sisa perubahan akun tamu lama (kalau ada) sebelum ganti sesi. */
async function flushBeforeSwitch() {
  const { data } = await client().auth.getSession()
  if (data.session) await syncNow()
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  await flushBeforeSwitch()
  const { error } = await client().auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw error
}

/** Daftar akun baru. Hasil true = perlu konfirmasi lewat email dulu. */
export async function signUpWithPassword(
  name: string,
  email: string,
  password: string,
): Promise<boolean> {
  await flushBeforeSwitch()
  const { data, error } = await client().auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/`,
      data: { full_name: name.trim() },
    },
  })
  if (error) throw error
  return !data.session
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await client().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/atur-sandi`,
  })
  if (error) throw error
}

export async function updateName(name: string): Promise<void> {
  const { error } = await client().auth.updateUser({ data: { full_name: name.trim() } })
  if (error) throw error
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await client().auth.updateUser({ password })
  if (error) throw error
}

/** Pesan error Supabase Auth dalam Bahasa Indonesia. */
export function authErrorMessage(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e)
  if (/invalid login credentials/i.test(text)) return 'Email atau kata sandi salah.'
  if (/email not confirmed/i.test(text))
    return 'Email belum dikonfirmasi. Cek kotak masuk email kamu.'
  if (/already registered|already been registered/i.test(text))
    return 'Email ini sudah terdaftar. Silakan masuk.'
  if (/at least|weak|password should/i.test(text))
    return 'Kata sandi terlalu lemah. Minimal 8 karakter.'
  if (/not authorized/i.test(text)) return 'Email ini belum bisa menerima email dari aplikasi.'
  if (/rate limit|security purposes/i.test(text))
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  if (/same.*password|different from the old/i.test(text))
    return 'Kata sandi baru harus berbeda dari yang lama.'
  if (/failed to fetch|network/i.test(text)) return 'Tidak ada koneksi internet.'
  return text
}

/**
 * Pindah ke halaman login Google. Perubahan lokal dikirim dulu (pakai sesi lama)
 * supaya tidak hilang. Setelah login, Google mengembalikan ke halaman Masuk, lalu ke beranda.
 */
export async function signInWithGoogle(): Promise<void> {
  await flushBeforeSwitch()
  const { error } = await client().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/masuk` },
  })
  if (error) throw error
}

/**
 * Keluar dan hapus data dari perangkat ini. Ditolak kalau masih ada perubahan
 * yang belum terkirim (misal offline), supaya tidak ada data yang hilang.
 */
export async function signOut(): Promise<void> {
  const sb = client()
  await syncNow()
  if ((await db.outbox.count()) > 0) {
    throw new Error(
      'Masih ada perubahan yang belum tersinkron. Sambungkan internet, lalu coba lagi.',
    )
  }
  await sb.auth.signOut()
  await resetLocalData(null)
  window.location.reload()
}

let adopting = false

/**
 * Kalau data di perangkat ini milik akun lain (atau akun tamu), ganti dengan data akun
 * yang login: hapus data lokal lalu muat ulang, sinkron pertama menarik semuanya.
 */
async function adoptAccount(userId: string) {
  if (adopting) return
  adopting = true
  try {
    const owner = (await db.meta.get(ACCOUNT_KEY))?.value
    if (owner === userId) {
      void syncNow()
      return
    }
    await resetLocalData(userId)
    window.location.reload()
  } catch (e) {
    void logError('auth', e)
  } finally {
    adopting = false
  }
}

/**
 * Hapus data lokal yang ikut sinkron. Perubahan akun tamu lama sudah dikirim
 * sebelum login (flushBeforeSwitch); data yang dibuat sebelum login hanya data
 * bawaan, jadi tidak perlu dibackup.
 */
async function resetLocalData(newOwner: string | null) {
  const tables = syncedTableNames().map((t) => db.table(t))
  await db.transaction('rw', [...tables, db.outbox, db.meta], async () => {
    await Promise.all(tables.map((t) => t.clear()))
    await db.outbox.clear()
    await db.meta.clear()
    if (newOwner) await db.meta.put({ key: ACCOUNT_KEY, value: newOwner })
  })
}
