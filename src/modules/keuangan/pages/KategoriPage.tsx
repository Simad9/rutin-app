import { Tag } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { monthKey } from '@/core/lib/format'
import type { Category, Pos } from '../db'
import { removeRow, saveCategory } from '../lib/actions'
import { POS_META, POS_ORDER, posPct } from '../lib/budget'
import { useBudgetMonth, useCategories } from '../lib/hooks'

const KEYWORD_PREVIEW = 5

function keywordSummary(c: Category): string {
  const rest = c.keywords.length - KEYWORD_PREVIEW
  const shown = c.keywords.slice(0, KEYWORD_PREVIEW).join(', ')
  return rest > 0 ? `${shown} +${rest}` : shown || 'Belum ada kata kunci'
}

export default function KategoriPage() {
  const categories = useCategories()
  const budget = useBudgetMonth(monthKey())
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Category | 'baru' | null>(null)
  const pct = (pos: Pos) => (budget ? posPct(budget, pos) : 0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!categories) return []
    if (!q) return categories
    return categories.filter((c) => c.name.includes(q) || c.keywords.some((k) => k.includes(q)))
  }, [categories, query])

  return (
    <ModulePageLayout
      title="Kategori & kata kunci"
      back="/lainnya"
      backMobileOnly
      className="max-w-xl"
      actions={
        <Button variant="secondary" size="sm" onClick={() => setEditing('baru')}>
          + Tambah
        </Button>
      }
    >
      <div className="space-y-2">
        <Label htmlFor="cari-kategori">Cari</Label>
        <Input
          id="cari-kategori"
          type="search"
          placeholder="Cari kategori atau kata kunci"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {POS_ORDER.map((pos) => {
        const list = filtered.filter((c) => c.pos === pos)
        if (!list.length) return null
        return (
          <section key={pos} className="space-y-2">
            <h2 className="text-xs text-muted-foreground">
              Pos {pct(pos)}% · {POS_META[pos].label}
              {pos === 'C' && ' (juga kategori tak dikenal)'}
            </h2>
            <ListGroup>
              {list.map((c) => (
                <ListRow
                  key={c.id}
                  icon={Tag}
                  title={c.name}
                  description={keywordSummary(c)}
                  value={`${pct(c.pos)}%`}
                  onClick={() => setEditing(c)}
                />
              ))}
            </ListGroup>
          </section>
        )
      })}
      {categories && !filtered.length && (
        <p className="text-sm text-muted-foreground">Tidak ada yang cocok.</p>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <CategoryForm
            category={editing === 'baru' ? null : editing}
            pct={pct}
            onClose={() => setEditing(null)}
          />
        )}
      </Dialog>
    </ModulePageLayout>
  )
}

function CategoryForm({
  category,
  pct,
  onClose,
}: {
  category: Category | null
  pct: (pos: Pos) => number
  onClose: () => void
}) {
  const [name, setName] = useState(category?.name ?? '')
  const [pos, setPos] = useState<Pos>(category?.pos ?? 'B')
  const [meal, setMeal] = useState(category?.is_daily_meal ?? false)
  const [keywords, setKeywords] = useState(category?.keywords.join(', ') ?? '')
  const [busy, setBusy] = useState(false)

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
      onClose()
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    const clean = name.trim().toLowerCase()
    const list = [
      ...new Set(
        keywords
          .split(',')
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean),
      ),
    ]
    await saveCategory({ id: category?.id, name: clean, pos, is_daily_meal: meal, keywords: list })
  }

  return (
    <DialogContent mobile="sheet">
      <DialogHeader>
        <DialogTitle>{category ? 'Ubah kategori' : 'Tambah kategori'}</DialogTitle>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void run(save)
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="kat-nama">Nama</Label>
          <Input
            id="kat-nama"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
          />
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Pos</legend>
          <div className="flex flex-wrap gap-2">
            {POS_ORDER.map((p) => (
              <Chip key={p} selected={pos === p} onClick={() => setPos(p)}>
                {pct(p)}% {POS_META[p].short}
              </Chip>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <Label htmlFor="kat-kunci">Kata kunci</Label>
          <Textarea
            id="kat-kunci"
            rows={3}
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="pisahkan dengan koma"
          />
          <DialogDescription>
            Kata kunci dicocokkan dengan frasa sebelum angka di jurnal.
          </DialogDescription>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={meal}
            onChange={(e) => setMeal(e.target.checked)}
          />
          Hitung di rekap makan per hari
        </label>
        <div className="grid grid-cols-2 gap-3">
          {category ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void run(() => removeRow('categories', category.id))}
            >
              Hapus
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
          )}
          <Button type="submit" disabled={busy || !name.trim()}>
            Simpan
          </Button>
        </div>
      </form>
    </DialogContent>
  )
}
