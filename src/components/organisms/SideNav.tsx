import { ChevronsUpDown, LogOut, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { SyncStatusBadge } from '@/components/molecules/SyncStatusBadge'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useActiveNav } from '@/core/hooks/useActiveNav'
import { cn } from '@/core/lib/utils'
import { signOut, useAuth } from '@/core/sync/auth'
import type { NavItem } from './BottomNav'

export function SideNav({ items, tagline }: { items: NavItem[]; tagline: string }) {
  const active = useActiveNav(items.map((i) => i.to))
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[74px] flex-col border-r bg-card md:flex xl:w-60">
      <div className="px-2 pt-6 pb-6 text-center xl:px-7 xl:pt-7 xl:text-left">
        <p className="text-sm font-semibold text-primary xl:text-xl xl:text-foreground">Rutin</p>
        <p className="hidden text-xs text-muted-foreground xl:block">{tagline}</p>
      </div>
      <nav aria-label="Navigasi utama" className="flex-1">
        <ul className="flex flex-col gap-2 px-1 xl:gap-1 xl:px-4">
          {items.map(({ to, label, icon: Icon }) => {
            const isActive = to === active
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'group flex flex-col items-center gap-1 rounded-md py-1 text-[11px] transition-colors xl:min-h-11 xl:flex-row xl:gap-3 xl:px-3 xl:py-2 xl:text-base',
                    isActive
                      ? 'text-primary xl:bg-muted'
                      : 'text-muted-foreground hover:text-foreground xl:hover:bg-muted/60',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-8 w-12 items-center justify-center rounded-full xl:h-auto xl:w-auto',
                      isActive && 'bg-muted xl:bg-transparent',
                    )}
                  >
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="space-y-2 p-2 xl:p-4">
        <div className="hidden rounded-md bg-muted px-3 py-2 xl:block">
          <SyncStatusBadge />
        </div>
        <AccountMenu />
      </div>
    </aside>
  )
}

function AccountMenu() {
  const { name, email } = useAuth()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!name) return null

  async function onSignOut() {
    setBusy(true)
    setError(null)
    try {
      await signOut()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  const item =
    'flex min-h-10 w-full items-center gap-3 rounded-sm px-3 text-sm transition-colors hover:bg-muted disabled:opacity-50'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Menu akun ${name}`}
          className="flex w-full flex-col items-center gap-1 rounded-md py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground data-[state=open]:text-foreground xl:min-h-11 xl:flex-row xl:gap-3 xl:px-3 xl:py-2 xl:text-sm xl:hover:bg-muted/60 xl:data-[state=open]:bg-muted"
        >
          <span
            aria-hidden
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          >
            {name[0]?.toUpperCase()}
          </span>
          <span className="max-w-full truncate xl:flex-1 xl:text-left">{name}</span>
          <ChevronsUpDown className="hidden size-4 shrink-0 xl:block" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" align="end" className="w-60 p-1">
        <div className="px-3 py-2">
          <p className="truncate text-sm font-medium">{name}</p>
          {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
        </div>
        <div className="my-1 h-px bg-border" />
        <Link to="/lainnya/akun" className={item} onClick={() => setOpen(false)}>
          <UserRound className="size-4" aria-hidden /> Akun
        </Link>
        <button
          type="button"
          className={cn(item, 'text-destructive')}
          disabled={busy}
          onClick={() => void onSignOut()}
        >
          <LogOut className="size-4" aria-hidden /> Keluar
        </button>
        {error && (
          <p className="px-3 py-2 text-xs text-destructive" role="alert">
            {error}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
