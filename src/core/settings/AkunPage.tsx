import { KeyRound, LogOut, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card, IconBox } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authErrorMessage, signOut, updateName, useAuth } from '@/core/sync/auth'

function NameForm({ current }: { current: string }) {
  const [name, setName] = useState(current)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setNote(null)
    try {
      await updateName(name)
      setNote('Nama disimpan.')
    } catch (err) {
      setNote(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="space-y-1.5" onSubmit={(e) => void onSubmit(e)}>
      <Label htmlFor="akun-name">Nama</Label>
      <div className="flex gap-2">
        <Input
          id="akun-name"
          autoComplete="name"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={busy || name.trim() === current}>
          Simpan
        </Button>
      </div>
      {note && (
        <p className="text-xs text-muted-foreground" role="status">
          {note}
        </p>
      )}
    </form>
  )
}

export default function AkunPage() {
  const { ready, name, email } = useAuth()
  const [error, setError] = useState<string | null>(null)

  return (
    <ModulePageLayout title="Akun" back="/lainnya" backMobileOnly className="max-w-xl">
      {ready && email && (
        <Card className="space-y-4 p-4">
          <div className="flex gap-3">
            <IconBox>
              <UserRound />
            </IconBox>
            <div className="min-w-0">
              <h2 className="truncate text-base font-medium">{name}</h2>
              <p className="truncate text-sm text-muted-foreground">{email}</p>
            </div>
          </div>
          <NameForm key={name} current={name ?? ''} />
          <p className="text-xs text-muted-foreground">
            Data tersinkron ke akun ini. Keluar akan menghapus data dari perangkat ini saja, data di
            akun tetap aman.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button asChild variant="secondary">
              <Link to="/atur-sandi">
                <KeyRound className="size-4" aria-hidden /> Ganti kata sandi
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                void signOut().catch((e: unknown) =>
                  setError(e instanceof Error ? e.message : String(e)),
                )
              }
            >
              <LogOut className="size-4" aria-hidden /> Keluar
            </Button>
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </Card>
      )}
    </ModulePageLayout>
  )
}
