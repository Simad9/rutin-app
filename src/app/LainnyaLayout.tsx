import { Link2, Palette, RefreshCw } from 'lucide-react'
import { Outlet, useLocation } from 'react-router'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { useActiveNav } from '@/core/hooks/useActiveNav'
import { cn } from '@/core/lib/utils'
import TampilanPage from '@/core/settings/TampilanPage'
import { useActiveModules } from './modules'

const CORE_GROUPS = [
  {
    title: 'Data & integrasi',
    items: [
      {
        to: '/lainnya/sinkron',
        label: 'Sinkron & backup',
        description: 'Google Sheets, Notion, ekspor',
        icon: RefreshCw,
      },
      {
        to: '/lainnya/tautan',
        label: 'Tautan',
        description: 'Spreadsheet, Docs, Notion, template',
        icon: Link2,
      },
    ],
  },
  {
    title: 'Aplikasi',
    items: [
      {
        to: '/lainnya/tampilan',
        label: 'Tampilan',
        description: 'Mode gelap/terang, warna aksen',
        icon: Palette,
      },
    ],
  },
]

export default function LainnyaLayout() {
  const { pathname } = useLocation()
  const atIndex = pathname.replace(/\/$/, '') === '/lainnya'
  const groups = [
    ...useActiveModules().map((m) => ({
      title: m.name,
      items: m.more.map((i) => ({
        to: `/lainnya/${m.id}/${i.path}`,
        label: i.label,
        description: i.description,
        icon: i.icon,
      })),
    })),
    ...CORE_GROUPS,
  ].filter((g) => g.items.length)
  const active =
    useActiveNav(groups.flatMap((g) => g.items.map((i) => i.to))) ??
    (atIndex ? '/lainnya/tampilan' : undefined)

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
      <nav aria-label="Menu lainnya" className={cn('space-y-5', !atIndex && 'max-md:hidden')}>
        <h1 className="text-xl font-semibold md:text-2xl">Lainnya</h1>
        {groups.map((g) => (
          <section key={g.title} className="space-y-2">
            <h2 className="text-xs text-muted-foreground">{g.title}</h2>
            <ListGroup>
              {g.items.map((i) => (
                <ListRow
                  key={i.to}
                  to={i.to}
                  icon={i.icon}
                  title={i.label}
                  description={i.description}
                  active={i.to === active}
                />
              ))}
            </ListGroup>
          </section>
        ))}
      </nav>
      <div className={cn('min-w-0 md:pt-1', atIndex && 'max-md:hidden')}>
        {atIndex ? <TampilanPage /> : <Outlet />}
      </div>
    </div>
  )
}
