# Rutin (Habit Tracker)

Aplikasi pribadi yang menyatukan kebiasaan harian dalam satu tempat. Dipakai sendiri dulu, disiapkan agar bisa menjadi SaaS.

Modul 1: **jurnal pengeluaran harian**. User menulis jurnal bebas, sistem menjumlahkan per kategori, menampilkan sisa budget, dan sinkron ke Google Sheets "Kalkulator Tabungan". Momen menulis bebas wajib dijaga: jangan ganti dengan form isian kaku.

- PRD: `docs/prd/prd.md`
- Tech stack: `docs/tech-stack/`
- Setup Claude: `docs/claude-setup/`
- Design system: `docs/design-system/README.md`. Token di `docs/design-system/tokens.json` (DTCG, sumber kebenaran) dan `theme.css` (CSS variables shadcn/ui). File desain di `docs/design-system/figcraft/`. Diakses lewat MCP `figcraft`.

## Tech stack
Detail dan alasan: `docs/tech-stack/tech-stack.md`.
- Vite + React + TypeScript (strict), SPA statis. Bukan Next.js.
- Tailwind CSS + shadcn/ui (komponen di `src/components/ui`)
- PWA lewat `vite-plugin-pwa`
- Offline-first: Dexie.js (IndexedDB) sebagai data utama, UI pakai `useLiveQuery`. Tanpa TanStack Query.
- Supabase sebagai backend: Postgres, Anonymous Sign-In, Edge Functions, `pg_cron`
- Integrasi: Google Apps Script (Sheets + backup Drive), Notion API (rekap bulanan)
- Recharts untuk grafik
- Hosting: Vercel Hobby (`*.vercel.app`), deploy otomatis dari GitHub, dilindungi Vercel Authentication. Domain sendiri + VPS (Dokploy) menyusul

## Struktur folder (modular)
Bagian bersama ada di `src/core/`. Setiap kebiasaan adalah satu modul di `src/modules/<nama>/` dengan halaman, tabel, dan logikanya sendiri.

```
src/
  app/                 # router, layout, navigasi, daftar modul aktif
  core/
    db/                # Dexie: tabel bersama + gabungan tabel dari tiap modul
    sync/sync.ts       # satu-satunya tempat yang memanggil Supabase
    settings/          # pengaturan, tema, warna aksen, aktif/nonaktif modul
    backup/            # ekspor/impor JSON/CSV
    integrations/      # panggilan ke Edge Function (Sheets, Notion)
  components/          # Atomic Design, komponen bersama
    ui/                # atoms: komponen shadcn/ui (Button, Input, Badge, ...)
    molecules/         # gabungan atoms (misal CategoryChip, AmountInput)
    organisms/         # bagian layar utuh (misal BottomNav, BudgetSummaryCard)
    templates/         # kerangka halaman (misal AppShell, ModulePageLayout)
  modules/
    keuangan/          # modul 1: jurnal pengeluaran
      module.ts        # manifest: id, nama, ikon, route, daftar tabel yang disinkron
      db.ts            # tabel Dexie milik modul
      pages/           # pages: halaman modul, memakai templates
      components/      # molecules/organisms khusus modul ini
      lib/             # logika modul (misal parser jurnal)
supabase/
  migrations/          # 0001_core.sql, 0100_keuangan.sql, ...
  functions/           # sync-sheet, notion-monthly-recap, weekly-backup
docs/
```

Aturan modul:
- Modul hanya boleh import dari `src/core/` dan `src/components/`, tidak dari modul lain.
- Atomic Design: atoms tidak import molecules/organisms; molecules hanya import atoms; organisms boleh import atoms dan molecules. Komponen yang dipakai 2 modul atau lebih dipindah ke `src/components/`.
- Data lokal lewat Dexie (tabel bertipe TypeScript). Tidak pakai ORM di server: skema ditulis SQL di `supabase/migrations/`, tipe dibuat dengan `npx supabase gen types typescript`.
- UI hanya membaca dan menulis lewat Dexie. Panggilan Supabase hanya di `src/core/sync/`.
- Tambah modul baru = folder baru di `src/modules/` + `module.ts` + migrasi SQL baru + daftar di `src/app/`. Kode modul lain tidak diubah.
- Tabel modul tetap wajib punya `user_id`, RLS, `updated_at`, dan `deleted` supaya ikut sinkron dan backup.

## Perintah
Package manager: Bun. Jangan pakai npm/pnpm agar lockfile tetap satu (`bun.lock`).
- `bun run dev`: jalankan server pengembangan
- `bun run build`: build produksi
- `bun run lint`: cek lint
- `bun run test`: jalankan test

## Aturan
- Teks UI dalam Bahasa Indonesia.
- Pakai komponen shadcn/ui dan token dari `docs/design-system/tokens.json` / `theme.css`. Jangan menulis warna atau ukuran hardcode.
- Default dark mode, light mode tersedia. Warna aksen bisa dipilih user (hijau, biru, oranye) lewat preferensi: `class="dark"` dan `data-accent="green|blue|orange"` di `<html>`.
- Harus jalan offline (PWA), lalu sinkron ke database saat online.
- Biaya Rp0: hanya pakai paket gratis.
- Setiap tabel Supabase wajib punya kolom `user_id` dan Row Level Security (RLS).
- Perubahan skema database lewat file migrasi di `supabase/migrations`, bukan lewat dashboard.
- Jangan commit `.env`. Kunci Supabase hanya `anon key` di frontend; `service_role` tidak boleh ada di kode klien.
- Jalankan `bun run lint` dan `bun run test` sebelum menyatakan pekerjaan selesai.

## Alur kerja fitur
1. Baca spesifikasi fitur di `docs/prd/`.
2. Cek desain dan token di `docs/design-system/` (FigCraft).
3. Tulis kode dan test.
4. Review dengan `/code-review` sebelum merge.

## Mencari dan memasang skill
- Pakai skill `find-skills` untuk mencari skill lain.
- Pasang skill hanya di proyek ini (`.claude/skills/`). Jangan pakai flag `-g` atau `-y`.
- Tunjukkan dulu skill yang ditemukan (nama, sumber, jumlah install) dan minta persetujuan sebelum memasang.

## Alur kerja dan skill
Claude memilih skill sendiri berdasarkan permintaan. Ikuti panduan per tahap ini.

### Cari ide dan PRD
- Uji ide atau fitur baru dengan skill `grilling` sebelum dibangun.
- Simpan hasil ide dan spesifikasi di `docs/prd/`.
- Butuh kemampuan baru? Cari skill dengan `find-skills`.

### Coding
- Ponytail selalu aktif saat coding: cek dulu apakah kode perlu ada, apakah sudah ada di codebase, atau cukup pakai fitur bawaan.
- Fitur baru: `lean-build`. Bug: `investigate-first` lalu `surgical-patch`. Refactor: `safe-refactor`.
- Sebelum selesai: jalankan lint dan test, lalu `verify-and-stop`.
- Sebelum merge: `/code-review`, `/simplify`, `/ponytail review`, dan `/security-review` untuk perubahan auth atau database.

### Desain
- Buat dan ubah desain lewat MCP `figcraft`. File `.figcraft` di `docs/design-system/figcraft/`.
- Ubah token di `tokens.json` dulu, lalu samakan `theme.css`.
- Grafik dan statistik (streak, heatmap): skill `dataviz`.
- Terapkan desain ke kode dengan komponen shadcn/ui dan token, tanpa warna hardcode.

## graphify
Repo ini punya knowledge graph kode di `graphify-out/` (tidak di-commit). Pakai graph dulu sebelum membaca file.
- Sebelum grep, search, atau membaca file sumber: jalankan `graphify query "<pertanyaan>"`. Baca file mentah hanya di baris yang sudah ditunjuk graph. Sertakan aturan ini di prompt subagent yang menjelajah kode.
- Hubungan dua bagian: `graphify path "<A>" "<B>"`. Penjelasan satu konsep: `graphify explain "<konsep>"`. Dampak perubahan: `graphify affected "<simbol>"`.
- `graphify-out/GRAPH_REPORT.md` hanya untuk review arsitektur besar.
- Setelah mengubah kode, jalankan `graphify update .` (AST saja, tanpa biaya API).
- Jika `graphify-out/` belum ada (clone baru), jalankan `graphify update .` dulu.
