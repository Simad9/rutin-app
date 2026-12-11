# Rutin (Habit Tracker)

Aplikasi pribadi untuk mencatat dan membangun kebiasaan harian. Dipakai sendiri dulu, disiapkan agar bisa menjadi SaaS.

- PRD: `docs/prd/`
- Tech stack: `docs/tech-stack/`
- Setup Claude: `docs/claude-setup/`
- Design system: `docs/design-system/`, file desain `.figcraft` di `design/`, token di `design/tokens/`. Diakses lewat MCP `figcraft`.

## Tech stack
- Vite + React + TypeScript (strict)
- Tailwind CSS + shadcn/ui (komponen di `src/components/ui`)
- PWA lewat `vite-plugin-pwa`
- Supabase (Postgres + Auth), data diakses lewat TanStack Query
- Recharts untuk grafik streak dan statistik
- Hosting: Cloudflare Pages atau Vercel, deploy otomatis dari GitHub

## Perintah
- `npm run dev`: jalankan server pengembangan
- `npm run build`: build produksi
- `npm run lint`: cek lint
- `npm run test`: jalankan test

## Aturan
- Teks UI dalam Bahasa Indonesia.
- Pakai komponen shadcn/ui dan token dari `design/tokens/`. Jangan menulis warna atau ukuran hardcode.
- Default dark mode, light mode tersedia. Warna aksen bisa dipilih user (hijau, biru, oranye) lewat preferensi.
- Setiap tabel Supabase wajib punya kolom `user_id` dan Row Level Security (RLS).
- Perubahan skema database lewat file migrasi di `supabase/migrations`, bukan lewat dashboard.
- Jangan commit `.env`. Kunci Supabase hanya `anon key` di frontend; `service_role` tidak boleh ada di kode klien.
- Jalankan `npm run lint` dan `npm run test` sebelum menyatakan pekerjaan selesai.

## Alur kerja fitur
1. Baca spesifikasi fitur di `docs/prd/`.
2. Cek desain dan token di `design/` (FigCraft).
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
- Buat dan ubah desain lewat MCP `figcraft`. File `.figcraft` di `design/`, token di `design/tokens/`.
- Dokumentasi design system di `docs/design-system/`.
- Grafik dan statistik (streak, heatmap): skill `dataviz`.
- Terapkan desain ke kode dengan komponen shadcn/ui dan token, tanpa warna hardcode.
