import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useApplyTheme } from '@/core/settings/settings'
import {
  authErrorMessage,
  getRememberMe,
  sendPasswordReset,
  setRememberMe,
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
  updatePassword,
  useAuth,
} from '@/core/sync/auth'

export type AuthMode = 'masuk' | 'daftar' | 'lupa' | 'atur'

const COPY: Record<AuthMode, { title: string; subtitle: string; submit: string }> = {
  masuk: {
    title: 'Masuk',
    subtitle: 'Data kamu sama di HP dan laptop.',
    submit: 'Masuk',
  },
  daftar: {
    title: 'Daftar',
    subtitle: 'Buat akun supaya data tersimpan dan tersinkron.',
    submit: 'Daftar',
  },
  lupa: {
    title: 'Lupa kata sandi',
    subtitle: 'Kami kirim tautan untuk membuat kata sandi baru.',
    submit: 'Kirim tautan',
  },
  atur: {
    title: 'Kata sandi baru',
    subtitle: 'Buat kata sandi baru untuk akun kamu.',
    submit: 'Simpan kata sandi',
  },
}

const MIN_PASSWORD = 8

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="currentColor"
        d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.95S8.78 6.28 12 6.28c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.74 14.55 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51z"
      />
    </svg>
  )
}

function Field({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: (id: string) => ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  )
}

export default function AuthPage({ mode }: { mode: AuthMode }) {
  useApplyTheme()
  const navigate = useNavigate()
  const { ready, email: signedInEmail } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(getRememberMe)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const copy = COPY[mode]
  const needsEmail = mode !== 'atur'
  const needsPassword = mode !== 'lupa'

  // Sudah login: halaman masuk/daftar tidak perlu, langsung ke app.
  // 'atur' tetap tampil: tautan reset kata sandi juga membuat sesi login.
  if (ready && signedInEmail && mode !== 'atur') return <Navigate to="/" replace />
  if (ready && !signedInEmail && mode === 'atur') return <Navigate to="/lupa-sandi" replace />

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await task()
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (mode === 'masuk' || mode === 'daftar') setRememberMe(remember)
    void run(async () => {
      if (mode === 'masuk') {
        await signInWithPassword(email, password)
      } else if (mode === 'daftar') {
        if (password.length < MIN_PASSWORD) {
          throw new Error(`Kata sandi minimal ${MIN_PASSWORD} karakter.`)
        }
        const needsConfirm = await signUpWithPassword(name, email, password)
        if (needsConfirm) {
          setNotice(`Cek email ${email.trim()} dan klik tautan konfirmasi, lalu masuk.`)
        }
      } else if (mode === 'lupa') {
        await sendPasswordReset(email)
        setNotice(`Kalau ${email.trim()} terdaftar, tautan reset sudah dikirim ke email itu.`)
      } else {
        if (password.length < MIN_PASSWORD) {
          throw new Error(`Kata sandi minimal ${MIN_PASSWORD} karakter.`)
        }
        await updatePassword(password)
        void navigate('/', { replace: true })
      }
    })
  }

  function onGoogle() {
    setRememberMe(remember)
    void run(signInWithGoogle)
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <p className="text-sm font-semibold text-primary">Rutin</p>
          <h1 className="text-2xl font-semibold">{copy.title}</h1>
          <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
        </div>

        <Card className="space-y-4 p-5">
          {(mode === 'masuk' || mode === 'daftar') && (
            <>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={onGoogle}
              >
                <GoogleIcon /> Lanjut dengan Google
              </Button>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                atau dengan email
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form className="space-y-3" onSubmit={onSubmit}>
            {mode === 'daftar' && (
              <Field id="auth-name" label="Nama">
                {(id) => (
                  <Input
                    id={id}
                    autoComplete="name"
                    required
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                )}
              </Field>
            )}
            {needsEmail && (
              <Field id="auth-email" label="Email">
                {(id) => (
                  <Input
                    id={id}
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                )}
              </Field>
            )}
            {needsPassword && (
              <Field id="auth-password" label={mode === 'masuk' ? 'Kata sandi' : 'Kata sandi baru'}>
                {(id) => (
                  <Input
                    id={id}
                    type="password"
                    autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
                    minLength={mode === 'masuk' ? undefined : MIN_PASSWORD}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                )}
              </Field>
            )}
            {(mode === 'masuk' || mode === 'daftar') && (
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  Ingat saya
                </label>
                {mode === 'masuk' && (
                  <Link to="/lupa-sandi" className="text-xs text-muted-foreground underline">
                    Lupa kata sandi?
                  </Link>
                )}
              </div>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {copy.submit}
            </Button>
          </form>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-sm bg-muted px-3 py-2 text-sm" role="status">
              {notice}
            </p>
          )}
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          {mode === 'masuk' && (
            <>
              Belum punya akun?{' '}
              <Link to="/daftar" className="font-medium text-foreground underline">
                Daftar
              </Link>
            </>
          )}
          {mode === 'daftar' && (
            <>
              Sudah punya akun?{' '}
              <Link to="/masuk" className="font-medium text-foreground underline">
                Masuk
              </Link>
            </>
          )}
          {mode === 'lupa' && (
            <Link to="/masuk" className="font-medium text-foreground underline">
              Kembali ke halaman masuk
            </Link>
          )}
        </p>
      </div>
    </main>
  )
}
