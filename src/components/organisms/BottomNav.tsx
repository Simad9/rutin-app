import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { useActiveNav } from '@/core/hooks/useActiveNav'
import { cn } from '@/core/lib/utils'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export function BottomNav({ items }: { items: NavItem[] }) {
  const active = useActiveNav(items.map((i) => i.to))
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {items.map(({ to, label, icon: Icon }) => {
          const isActive = to === active
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 text-xs',
                  isActive ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <span
                  className={cn(
                    'inline-flex h-8 w-14 items-center justify-center rounded-full',
                    isActive && 'bg-muted',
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
  )
}
