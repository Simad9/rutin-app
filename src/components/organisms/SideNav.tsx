import { Link } from 'react-router'
import { SyncStatusBadge } from '@/components/molecules/SyncStatusBadge'
import { useActiveNav } from '@/core/hooks/useActiveNav'
import { cn } from '@/core/lib/utils'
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
      <div className="hidden p-4 xl:block">
        <div className="rounded-md bg-muted px-3 py-2">
          <SyncStatusBadge />
        </div>
      </div>
    </aside>
  )
}
