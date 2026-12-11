# Tech Stack: Rutin (Habit Tracker)

Kebutuhan: web + HP (PWA), ringan dan cepat dikerjakan, gratis total, utama untuk pribadi tapi siap jadi SaaS.
Fitur pertama: jurnal pengeluaran harian (tulis bebas + rangkuman kategori + kalkulator). Harus bisa offline, lalu sinkron ke database saat online. Belum perlu login.

| Bagian | Pilihan | Alasan |
|---|---|---|
| Frontend | Vite + React + TypeScript | Ringan, build cepat, tanpa server sendiri |
| UI | Tailwind CSS + shadcn/ui | Komponen siap pakai, cocok untuk design system |
| PWA | vite-plugin-pwa | Bisa di-install di HP, aset aplikasi tersimpan untuk offline |
| Database lokal (offline) | Dexie.js (IndexedDB) | Sumber data utama di perangkat. Tulis jurnal tetap jalan tanpa internet |
| Tampilan data | `useLiveQuery` dari Dexie | UI langsung update saat data lokal berubah |
| Database cloud | Supabase (Postgres) | Paket gratis, tempat backup dan sinkron antar perangkat |
| Identitas tanpa login | Supabase Anonymous Sign-In | User dapat `user_id` tanpa form login. Nanti bisa di-upgrade ke akun email/Google tanpa kehilangan data |
| Grafik | Recharts | Ringan untuk grafik pengeluaran per kategori |
| Sinkron spreadsheet | Google Apps Script Web App + Supabase Edge Function | Gratis, tidak perlu Google Cloud project |
| Rekap bulanan ke Notion | Notion API + Supabase Edge Function | Gratis, token Notion aman di server |
| Backup mingguan | `pg_cron` + Edge Function + Apps Script ke Google Drive | Gratis, tanpa Google Cloud project |
| Hosting frontend | Cloudflare Pages (gratis) | Deploy otomatis dari GitHub, 500 build/bulan |

## Keputusan arsitektur (final)
- **Bukan Next.js.** Frontend = Vite + React SPA statis. Semua logika jalan di browser karena data utama ada di perangkat (offline-first).
- **Backend tidak dibuat sendiri.** Supabase berperan sebagai backend: Postgres, Auth (anonymous), Edge Functions (sinkron Sheets, rekap Notion), `pg_cron`.
- **Modular:** bagian bersama di `src/core/` (navigasi, pengaturan, tema, sinkron offline, backup, Sheets/Notion). Setiap kebiasaan satu modul di `src/modules/<nama>/` dengan tabel sendiri. Mesin sinkron dan backup generik: membaca daftar tabel dari `module.ts` tiap modul. Struktur folder lengkap ada di `CLAUDE.md`.
- **Satu repo**, dua bagian:
  - `src/` = frontend (React): `core/` + `modules/`.
  - `supabase/` = `migrations/` (skema SQL + RLS, satu file migrasi per modul) dan `functions/` (Edge Functions, Deno/TypeScript).
- **Cache: tanpa Redis.** Tiga lapis cache yang sudah cukup:
  1. Dexie (IndexedDB): data jurnal dan budget di perangkat, sekaligus mode offline.
  2. Service Worker (Workbox via `vite-plugin-pwa`): file aplikasi tersimpan, app terbuka tanpa internet.
  3. CDN Cloudflare Pages/Vercel: file statis cepat diakses.
- TanStack Query tidak dipakai. `useLiveQuery` dari Dexie sudah cukup.

## Alur offline-first
1. Semua tulis dan baca lewat Dexie (IndexedDB) dulu.
2. Setiap baris punya `id` UUID dibuat di perangkat, `updated_at`, `deleted` (soft delete), dan `synced`.
3. Saat online (event `online`, buka app, atau tombol sinkron): kirim baris `synced = false` ke Supabase (upsert), lalu tarik baris dari Supabase yang `updated_at` lebih baru dari sinkron terakhir.
4. Konflik: data dengan `updated_at` terbaru menang. Cukup untuk 1 pengguna di beberapa perangkat.

Alternatif kalau sinkron manual terasa ribet nanti: PowerSync atau ElectricSQL. Belum perlu sekarang.

## Sinkron ke Google Sheets (kalkulator budget)
Bisa, dan tetap gratis. Pilihan: **Google Apps Script Web App** yang dipasang di spreadsheet kalkulator.

Alur:
1. App simpan jurnal + total per kategori di Dexie, lalu sinkron ke Supabase (seperti di atas).
2. Supabase Edge Function `sync-sheet` dipanggil setelah sinkron (atau lewat Database Webhook saat tabel berubah).
3. Edge Function kirim `POST` JSON ke URL Apps Script Web App, misal `{ date, totals: { makan: 32000, jajan: 5000 } }`, plus token rahasia.
4. Apps Script `doPost(e)` cek token, lalu tulis/ubah baris di tab khusus `Data App` (satu baris per tanggal/kategori). Sheet Tabungan mengambil angka dari `Data App` lewat rumus (misal `SUMIFS`), jadi layout Tabungan bisa diubah tanpa merusak sinkron. Ini mengganti klik tombol bintang.
5. Arah sebaliknya: Apps Script `doGet(e)` kembalikan daftar kategori dan budget dari sheet, supaya kategori di app selalu sama dengan spreadsheet.

Kenapa lewat Edge Function, bukan langsung dari browser:
- Token rahasia Apps Script tidak terlihat di kode app.
- Tidak kena masalah CORS dari Apps Script.

Kenapa bukan Google Sheets API langsung: perlu Google Cloud project + service account. Lebih ribet untuk satu spreadsheet pribadi.

Catatan: Apps Script punya kuota harian, tapi pemakaian beberapa kali sehari jauh di bawah batas. Struktur data (pos A/B/C, Overload 40%, saldo bank, dana disimpan, Rencana Pembayaran) mengikuti `docs/prd/prd.md`. Semua tabel itu disimpan di Dexie + Supabase dengan pola sinkron yang sama.

## Rekap bulanan ke Notion
Gratis lewat Notion API (internal integration).

1. Buat internal integration di Notion, lalu share halaman/database tujuan ke integration itu.
2. Simpan token di Supabase secrets (`NOTION_TOKEN`), bukan di kode app.
3. Edge Function `notion-monthly-recap` hitung total bulan itu dari Supabase, lalu `POST /v1/pages` ke Notion (judul bulan, total per pos, Overload, sisa budget).
4. Pemicu: saat user tutup bulan di app, atau terjadwal tiap tanggal 1 lewat `pg_cron` di Supabase.
5. Simpan `notion_page_id` per bulan supaya rekap tidak dobel kalau dipicu ulang.

## Deploy dan biaya (cek Desember 2026)
- **Frontend:** Cloudflare Pages. Push ke GitHub, otomatis build `npm run build` dan publish folder `dist/`. Free: 500 build/bulan, 20.000 file/situs.
- **Backend:** Supabase Cloud (project di region Singapore). Edge Functions di-deploy dengan `supabase functions deploy`, migrasi dengan `supabase db push`.
- **Batas Supabase Free:** database 500 MB, 5 GB egress, 500.000 Edge Function invocation, 50.000 MAU, 2 project aktif, pause setelah 1 minggu tidak aktif.
- Perkiraan pemakaian Rutin untuk 1 orang: jauh di bawah semua batas (jurnal teks harian hanya beberapa MB per tahun).
- Halaman harga Supabase tidak mencantumkan tarif kelebihan untuk paket Free. Biaya baru muncul kalau upgrade ke Pro sendiri.

## Backup otomatis ke Google Drive
Gratis, memakai Apps Script yang sama dengan sinkron Sheets. Tidak perlu Google Cloud project.

1. `pg_cron` di Supabase memanggil Edge Function `weekly-backup` setiap Minggu (misal 02:00 WIB).
2. Edge Function export semua tabel milik user ke satu file JSON (`rutin-backup-YYYY-MM-DD.json`).
3. Edge Function `POST` file itu ke Apps Script Web App dengan `action: "backup"` + token rahasia.
4. Apps Script `DriveApp.getFolderById(...).createFile(...)` simpan ke folder Drive `Rutin Backup`, lalu hapus backup lama dan sisakan 8 terakhir (2 bulan).
5. Ekspor manual (JSON/CSV) tetap ada di app, dibuat langsung dari Dexie. Ini juga mencakup data yang belum tersinkron.

Kenapa push dari Supabase, bukan Apps Script yang menarik: kunci Supabase tetap di server Supabase, tidak disimpan di Apps Script.
Format JSON backup juga dipakai untuk restore dan import.

## Skala data dan import data lama
- Perkiraan per hari: 1 jurnal (1-2 KB) + sekitar 10 item pengeluaran. Dengan index, maksimal sekitar 10 KB/hari.
- 4 tahun (sekitar 1.460 hari) = sekitar 15 MB. Batas Supabase Free 500 MB, jadi masih cukup untuk puluhan tahun.
- Import data lama: export Google Docs ke `.txt`/`.docx`, parse dengan script (pakai parser rangkuman yang sama dengan app), lalu insert sekali jalan ke Supabase. Setelah itu app menarik datanya ke Dexie seperti sinkron biasa.
- Dexie di perangkat sanggup menampung 15 MB tanpa masalah.

## Migrasi ke database lain
Supabase = Postgres biasa, jadi data mudah dipindah.
- Data dan skema: `supabase db dump` atau `pg_dump`, lalu restore ke Postgres mana pun (Neon, Railway, VPS sendiri).
- Bagian yang terikat ke Supabase dan perlu diganti saat pindah:
  - Auth (`auth.users`, anonymous sign-in) dan policy RLS yang memakai `auth.uid()`.
  - Edge Functions (Deno/TypeScript), bisa dipindah ke Cloudflare Workers dengan sedikit perubahan.
  - Panggilan `supabase-js` di frontend.
- Aturan supaya migrasi gampang: UI hanya bicara ke Dexie. Semua panggilan Supabase dikumpulkan di `src/core/sync/sync.ts`. Kalau backend diganti, cukup tulis ulang modul itu.
- Skema dikelola sebagai file SQL di `supabase/migrations/`, jadi bisa dijalankan ulang di Postgres lain.

## Rencana: AI chat dengan pgvector (nanti)
- `pgvector` tersedia di Supabase, termasuk paket Free. Aktifkan lewat migrasi: `create extension if not exists vector;`.
- Embedding gratis: Edge Function bisa memakai model bawaan Supabase `gte-small` (384 dimensi), tanpa API berbayar.
- Ukuran: sekitar 1,5 KB per jurnal. 4 tahun jurnal sekitar 2-3 MB, masih jauh di bawah 500 MB.
- Alur: jurnal baru, lalu Edge Function membuat embedding dan menyimpannya di tabel `journal_embeddings`. Saat chat, pertanyaan dijadikan embedding, cari jurnal paling mirip, lalu kirim ke LLM sebagai konteks.
- Catatan biaya: bagian LLM untuk menjawab chat (misal Claude API) kemungkinan berbayar. Diputuskan saat fitur ini dibangun.
- Dibuat sebagai modul sendiri (`src/modules/ai-chat/`) supaya tidak mengubah modul lain.

## Siap SaaS dari awal
- Setiap tabel punya kolom `user_id` dan Row Level Security (RLS) di Supabase. Anonymous sign-in sudah mengisi `user_id`, jadi struktur tidak berubah saat login diaktifkan.
- Pembayaran (Stripe / Midtrans / Lemon Squeezy) ditambah belakangan lewat Supabase Edge Functions.

## Catatan
- Supabase gratis mem-pause project setelah 7 hari tidak dipakai. Aplikasi dipakai harian, jadi aman. Data lokal tetap ada walau project ter-pause.
- Anonymous user hilang kalau data browser dihapus sebelum akun di-upgrade. Sediakan tombol export/backup sampai login diaktifkan.
- Notifikasi pengingat: web push di iPhone hanya jalan kalau PWA sudah di-"Add to Home Screen" (iOS 16.4+). Di Android jalan normal.

## Alternatif framework
- Next.js: pilih kalau nanti butuh landing page dengan SEO kuat. Lebih berat dari Vite.
