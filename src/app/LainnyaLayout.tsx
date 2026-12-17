import { ChevronRight, Link2, Palette, RefreshCw, Smartphone, UserRound } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { useActiveNav } from '@/core/hooks/useActiveNav'
import { cn } from '@/core/lib/utils'
import TampilanPage from '@/core/settings/TampilanPage'
import { authEnabled, useAuth } from '@/core/sync/auth'
import { useActiveModules } from './modules'

interface MenuItem {
  to: string
  label: string
  description: string
  icon: typeof UserRound
}

const AKUN_PATH = '/lainnya/akun'

/** Menu inti yang jarang dibuka: digabung jadi satu grup supaya Lainnya tidak penuh. */
const CORE_DATA: MenuItem[] = [
  {
    to: '/lainnya/sinkron',
    label: 'Sinkron & backup',
    description: 'Google Sheets, Notion, ekspor',
    icon: RefreshCw,
  },
  {
    to: '/lainnya/tautan',
    label: 'Tautan',
    description: 'Spreadsheet, Docs, Notion',
    icon: Link2,
  },
]

const CORE_APP: MenuItem[] = [
  {
    to: '/lainnya/tampilan',
    label: 'Tampilan',
    description: 'Mode gelap/terang, warna aksen',
    icon: Palette,
  },
  {
    to: '/lainnya/pasang',
    label: 'Pasang aplikasi',
    description: 'Buka dari layar utama, jalan offline',
    icon: Smartphone,
  },
]

export default function LainnyaLayout() {
  const { pathname } = useLocation()
  const name = useAuth((s) => s.name)
  const atIndex = pathname.replace(/\/$/, '') === '/lainnya'
  const modules = useActiveModules()

  const toItem = (m: (typeof modules)[number], i: (typeof m.more)[number]): MenuItem => ({
    to: `/lainnya/${m.id}/${i.path}`,
    label: i.label,
    description: i.description,
    icon: i.icon,
  })
  const groups = [
    ...modules.map((m) => ({
      title: m.name,
      items: m.more.filter((i) => !i.section).map((i) => toItem(m, i)),
    })),
    {
      title: 'Data & pengaturan',
      items: [
        ...CORE_DATA,
        ...modules.flatMap((m) =>
          m.more.filter((i) => i.section === 'data').map((i) => toItem(m, i)),
        ),
        ...CORE_APP,
      ],
    },
  ].filter((g) => g.items.length)

  const active =
    useActiveNav([AKUN_PATH, ...groups.flatMap((g) => g.items.map((i) => i.to))]) ??
    (atIndex ? '/lainnya/tampilan' : undefined)

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
      <nav aria-label="Menu lainnya" className={cn('space-y-6', !atIndex && 'max-md:hidden')}>
        <h1 className="text-xl font-semibold md:text-2xl">Lainnya</h1>
        <AkunCard name={name} active={active === AKUN_PATH} />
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
                  className="min-h-12 py-2.5"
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

/** Kartu profil ringkas di atas menu, ganti grup "Akun" yang isinya cuma satu baris. */
function AkunCard({ name, active }: { name: string | null; active: boolean }) {
  const initial = name?.[0]?.toUpperCase()
  return (
    <Link
      to={AKUN_PATH}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-3 rounded-md border bg-card px-4 py-3 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted/60',
        active && 'bg-muted',
      )}
    >
      <span
        aria-hidden
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground"
      >
        {initial ?? <UserRound className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base">
          {name ?? (authEnabled ? 'Belum masuk' : 'Mode offline')}
        </span>
        <span className="block text-sm text-muted-foreground">Akun, kata sandi, keluar</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  )
}
