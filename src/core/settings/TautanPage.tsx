import {
  BookOpen,
  ExternalLink,
  FileText,
  LayoutTemplate,
  Link2,
  Pencil,
  Sheet,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { ListGroup } from '@/components/molecules/ListRow'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { IconBox } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { isSafeLink, removeLink, saveLink, useSettings } from './settings'
import type { LinkKind, QuickLink } from './types'

const LINK_KINDS: Record<LinkKind, { label: string; icon: LucideIcon }> = {
  sheets: { label: 'Spreadsheet', icon: Sheet },
  docs: { label: 'Docs', icon: FileText },
  notion: { label: 'Notion', icon: BookOpen },
  template: { label: 'Template', icon: LayoutTemplate },
  lainnya: { label: 'Lainnya', icon: Link2 },
}

const PRESETS: { kind: LinkKind; label: string }[] = [
  { kind: 'sheets', label: 'Kalkulator Tabungan' },
  { kind: 'docs', label: 'Track Keuangan - NOW' },
  { kind: 'notion', label: 'Catatan KeUang-an Selama Hidup' },
  { kind: 'template', label: 'Template' },
]

function host(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

type Draft = Omit<QuickLink, 'id'> & { id?: string }

export default function TautanPage() {
  const { links } = useSettings()
  const [draft, setDraft] = useState<Draft | null>(null)

  return (
    <ModulePageLayout
      title="Tautan"
      back="/lainnya"
      backMobileOnly
      className="max-w-xl"
      actions={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setDraft({ label: '', url: '', kind: 'lainnya' })}
        >
          + Tambah
        </Button>
      }
    >
      <p className="-mt-2 text-sm text-muted-foreground">
        Simpan tautan spreadsheet, Docs, Notion, atau template. Sekali ketuk langsung terbuka di tab
        baru.
      </p>

      {links.length > 0 && (
        <ListGroup>
          {links.map((link) => {
            const Icon = LINK_KINDS[link.kind].icon
            return (
              <div key={link.id} className="flex items-center gap-1 pr-2">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-3 outline-none hover:bg-muted/60 focus-visible:bg-muted/60"
                >
                  <IconBox>
                    <Icon />
                  </IconBox>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{link.label}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {LINK_KINDS[link.kind].label} · {host(link.url)}
                    </span>
                  </span>
                  <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </a>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Ubah ${link.label}`}
                  onClick={() => setDraft(link)}
                >
                  <Pencil className="size-4" />
                </Button>
              </div>
            )
          })}
        </ListGroup>
      )}

      <section className="space-y-2">
        <h2 className="text-xs text-muted-foreground">Tambah cepat</h2>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Chip key={p.kind} onClick={() => setDraft({ label: p.label, url: '', kind: p.kind })}>
              + {LINK_KINDS[p.kind].label}
            </Chip>
          ))}
        </div>
      </section>

      <Dialog open={draft !== null} onOpenChange={(o) => !o && setDraft(null)}>
        {draft && (
          <LinkForm key={draft.id ?? 'baru'} draft={draft} onClose={() => setDraft(null)} />
        )}
      </Dialog>
    </ModulePageLayout>
  )
}

function LinkForm({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const [label, setLabel] = useState(draft.label)
  const [url, setUrl] = useState(draft.url)
  const [kind, setKind] = useState<LinkKind>(draft.kind)
  const [busy, setBusy] = useState(false)
  const valid = label.trim().length > 0 && isSafeLink(url.trim())

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <DialogContent mobile="sheet">
      <DialogHeader>
        <DialogTitle>{draft.id ? 'Ubah tautan' : 'Tambah tautan'}</DialogTitle>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid)
            void run(() => saveLink({ id: draft.id, label: label.trim(), url: url.trim(), kind }))
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="tautan-nama">Nama</Label>
          <Input id="tautan-nama" value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tautan-url">Alamat</Label>
          <Input
            id="tautan-url"
            type="url"
            inputMode="url"
            placeholder="https://docs.google.com/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-invalid={url.length > 0 && !isSafeLink(url.trim())}
          />
          <DialogDescription>
            Salin dari tombol Bagikan di Google atau Notion. Harus diawali https://.
          </DialogDescription>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tautan-jenis">Jenis</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as LinkKind)}>
            <SelectTrigger id="tautan-jenis">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(LINK_KINDS) as LinkKind[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {LINK_KINDS[k].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          {draft.id ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void run(() => removeLink(draft.id as string))}
            >
              Hapus
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
          )}
          <Button type="submit" disabled={busy || !valid}>
            Simpan
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
