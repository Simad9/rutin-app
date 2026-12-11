# Setup Claude Code

Catatan setup Claude Code untuk proyek Rutin.

## Di mana instruksi disimpan
- **PRD (`docs/prd/`)**: *apa* yang dibangun dan *kenapa*. Untuk manusia.
- **`CLAUDE.md` di root repo**: *bagaimana* Claude bekerja (stack, perintah, aturan). Dibaca otomatis setiap sesi.
- **Skill kustom**: `.claude/skills/<nama>/SKILL.md`, ikut di-commit ke repo.
- **Config MCP proyek**: `.mcp.json` di root repo.

## Cara memakai skill
- Ketik `/` di Claude Code untuk memilih skill, misalnya `/code-review`, `/simplify`, `/init`.
- Atau cukup bilang, misalnya "review kode ini". Claude memilih skill yang cocok.

## Connector dan MCP
| Nama | Fungsi | Status |
|---|---|---|
| FigCraft | Design system, file `.figcraft` di `docs/design-system/figcraft/` | Terpasang lewat `.mcp.json` |
| GitHub | Repo, PR, review | Belum terhubung |
| Notion | Opsional, kalau PRD juga disimpan di Notion | Terhubung |
| Supabase | Database dan auth | Ditambahkan saat mulai coding |

### Config FigCraft (`.mcp.json`)
FigCraft adalah app desain open-source dari ArtCraft ([getartcraft.com](https://getartcraft.com/apps/figcraft)). MCP-nya dijalankan lewat `figcraft-cli mcp` (stdio), tanpa perlu Figma.

```json
{
  "mcpServers": {
    "figcraft": {
      "command": "C:\\Program Files\\ArtCraft\\FigCraft\\figcraft-cli.exe",
      "args": ["mcp"]
    }
  }
}
```

- File desain disimpan sebagai `.figcraft` di `docs/design-system/figcraft/`.
- Untuk melihat Claude bekerja langsung di app: buka FigCraft dengan `figcraft --control 7979`, lalu ganti args menjadi `["mcp", "--attach", "7979"]`.
- Cek koneksi: jalankan `claude mcp list` di folder proyek. Saat pertama dibuka, Claude Code meminta persetujuan untuk server di `.mcp.json`.

## Skill bawaan yang relevan
- `grilling`: menguji PRD dan ide fitur.
- `lean-build`: membangun fitur baru tanpa berlebihan.
- `surgical-patch`, `investigate-first`: memperbaiki bug.
- `code-review`, `simplify`, `security-review`: sebelum merge.
- `run`, `verify-and-stop`: menjalankan aplikasi dan memastikan fitur jalan.
- `dataviz`: grafik streak, heatmap, statistik.
- `claude-api`: hanya jika ada fitur AI.

## Skill kustom (rencana)
- `/tambah-fitur`: baca spesifikasi di `docs/prd/`, cek desain di `docs/design-system/`, tulis kode dan test, lalu review.

## Plugin caveman
Membuat jawaban Claude sangat ringkas. Bagus untuk coding. Matikan dengan `stop caveman` saat diskusi.
