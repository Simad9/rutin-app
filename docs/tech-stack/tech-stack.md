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
| Hosting frontend | Vercel Hobby (gratis), alamat `*.vercel.app` | Deploy otomatis dari GitHub. Domain sendiri dan VPS menyusul |

## Keputusan arsitektur (final)
- **Bukan Next.js.** Frontend = Vite + React SPA statis. Semua logika jalan di browser karena data utama ada di perangkat (offline-first).
- **Backend tidak dibuat sendiri.** Supabase berperan sebagai backend: Postgres, Auth (anonymous), Edge Functions (sinkron Sheets, rekap Notion), `pg_cron`.
- **Modular:** bagian bersama di `src/core/` (navigasi, pengaturan, tema, sinkron offline, backup, Sheets/Notion). Setiap kebiasaan satu modul di `src/modules/<nama>/` dengan tabel sendiri. Mesin sinkron dan backup generik: membaca daftar tabel dari `module.ts` tiap modul. Struktur folder lengkap ada di `CLAUDE.md`.
- **Komponen UI: Atomic Design.** shadcn/ui = atoms (`src/components/ui/`), lalu `molecules/`, `organisms/`, `templates/` di `src/components/`. Pages ada di tiap modul.
- **Data layer, tanpa ORM server.** Klien: Dexie (tabel bertipe TypeScript, query, index, live query). Server: SQL migrasi + `supabase gen types typescript` untuk tipe. Kalau nanti butuh ORM Postgres (misal saat pindah dari Supabase), pakai Drizzle ORM.
- **Satu repo**, dua bagian:
  - `src/` = frontend (React): `core/` + `modules/`.
  - `supabase/` = `migrations/` (skema SQL + RLS, satu file migrasi per modul) dan `functions/` (Edge Functions, Deno/TypeScript).
- **Cache: tanpa Redis.** Tiga lapis cache yang sudah cukup:
  1. Dexie (IndexedDB): data jurnal dan budget di perangkat, sekaligus mode offline.
  2. Service Worker (Workbox via `vite-plugin-pwa`): file aplikasi tersimpan, app terbuka tanpa internet.
  3. CDN Vercel: file statis cepat diakses.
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
- **Frontend:** Vercel Hobby. Push ke GitHub, otomatis build `bun run build` dan publish folder `dist/`. Hobby hanya untuk pemakaian non-komersial: saat Rutin jadi SaaS berbayar, pindah ke Vercel Pro, VPS, atau Cloudflare Pages.
- **Backend:** Supabase Cloud (project di region Mumbai `ap-south-1`; Singapore tidak tersedia saat project dibuat). Edge Functions di-deploy dengan `supabase functions deploy`, migrasi dengan `supabase db push`.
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

## Rencana: AI chat dengan pgvector (ditunda, bukan MVP)
- `pgvector` tersedia di Supabase, termasuk paket Free. Aktifkan lewat migrasi: `create extension if not exists vector;`.
- Embedding gratis: Edge Function bisa memakai model bawaan Supabase `gte-small` (384 dimensi), tanpa API berbayar.
- Ukuran: sekitar 1,5 KB per jurnal. 4 tahun jurnal sekitar 2-3 MB, masih jauh di bawah 500 MB.
- Alur: jurnal baru, lalu Edge Function membuat embedding dan menyimpannya di tabel `journal_embeddings`. Saat chat, pertanyaan dijadikan embedding, cari jurnal paling mirip, lalu kirim ke LLM sebagai konteks.
- Catatan biaya: bagian LLM untuk menjawab chat (misal Claude API) kemungkinan berbayar. Diputuskan saat fitur ini dibangun.
- Dibuat sebagai modul sendiri (`src/modules/ai-chat/`) supaya tidak mengubah modul lain.

## Log dan trafik (gratis)
- **Trafik:** Vercel Web Analytics (ada kuota gratis di Hobby). Tanpa cookie, tidak merekam isi data. Log build dan request ada di dashboard Vercel.
- **Log backend:** Supabase Dashboard > Logs (API, Postgres, Auth, Edge Functions). Retensi paket Free pendek, jadi dipakai untuk debug, bukan arsip.
- **Error frontend:** catatan error lokal di tabel Dexie `error_logs` (`src/core/errors/errorLog.ts`). Menangkap error sinkron dan error yang tidak tertangani (`window.onerror`, `unhandledrejection`). Hanya pesan (maks 300 karakter) dan stack trace, maks 200 catatan terbaru. Tidak disinkron, tidak ikut backup, tidak dikirim ke mana pun. Dilihat di Pengaturan > Catatan error.
- **Sentry: ditunda** (diputuskan Des 2026). Alasan: pengguna hanya satu orang, data keuangan sebaiknya tidak keluar ke pihak ketiga, dan error saat offline tetap tidak terkirim. Dipertimbangkan lagi kalau app dipakai orang lain. Kalau dipasang: paket gratis, wajib `beforeSend` untuk membuang teks jurnal dan nominal.
- Aturan: jangan pernah `console.log` / log isi jurnal atau nominal di Edge Function.

## Keamanan data sensitif
Lapisan pengaman, dari luar ke dalam:
1. **Vercel Authentication** (Deployment Protection) untuk preview dan production. Sejak Sep 2026 tersedia gratis di semua paket. Hanya akun Vercel Wijdan yang bisa membuka situs; orang lain diarahkan ke halaman login Vercel. Nanti setelah punya domain sendiri, bisa ganti ke Cloudflare Access.
2. **Row Level Security** di semua tabel. Walau seseorang memanggil API Supabase langsung, dia hanya melihat data miliknya sendiri (kosong), bukan data Wijdan.
3. **Kunci:** hanya `anon key` di frontend (memang publik). `service_role`, token Notion, dan token Apps Script hanya di Supabase secrets.
4. **Repo GitHub private.** `.env` tidak di-commit.
5. **Supabase:** aktifkan CAPTCHA (Cloudflare Turnstile) untuk anonymous sign-in supaya tidak dipakai bot. Data di Supabase terenkripsi saat disimpan.
6. **Perangkat:** data Dexie di browser tidak terenkripsi. Kunci HP/laptop dengan PIN/sidik jari.

Catatan PWA: saat offline, app tetap terbuka dari cache Service Worker. Sesi login Vercel perlu diperbarui sesekali saat online.

## Pendukung pengembangan (default, bisa diubah)
| Bagian | Pilihan | Catatan |
|---|---|---|
| Package manager | Bun (`bun install`, `bun run dev`) | Sudah terpasang di laptop, install paling cepat, didukung Vercel dan Docker. Test tetap pakai Vitest (`bun run test`), bukan `bun test` |
| Routing | React Router | Route per modul didaftarkan dari `module.ts` |
| State UI | `useState` + Zustand (kalau perlu) | Data tetap di Dexie, Zustand hanya untuk state UI global |
| Validasi | Zod | Validasi hasil parser jurnal, form pengaturan, dan payload Edge Function |
| Tanggal & uang | date-fns + `Intl.NumberFormat('id-ID')` | Zona waktu tetap `Asia/Jakarta` |
| Lint & format | ESLint + Prettier | Dijalankan otomatis sebelum commit (lefthook) |
| Unit test | Vitest + Testing Library | Prioritas: parser jurnal dan perhitungan budget |
| E2E test | Playwright | Alur inti: tulis jurnal, offline, sinkron |
| CI | GitHub Actions (gratis untuk repo private, kuota menit terbatas) | `lint`, `typecheck`, `test` di setiap push |
| Lingkungan | 2 project Supabase Free: `rutin-dev` dan `rutin-prod` | Tanpa Docker di laptop. Migrasi diuji di dev dulu |
| Pengingat harian | Web Push (VAPID) + `pg_cron` + Edge Function | iPhone wajib "Add to Home Screen" |

## Worker, jadwal, dan sinkron offline
### Jadwal (`pg_cron` di Supabase)
| Job | Jadwal (WIB) | Isi |
|---|---|---|
| `weekly-backup` | Minggu 02:00 | Backup JSON ke Google Drive |
| `notion-monthly-recap` | Tanggal 1, 03:00 | Rekap bulan lalu ke Notion (kalau belum ditutup manual) |
| `daily-reminder` | Setiap hari, jam pilihan user | Web Push "sudah tulis jurnal hari ini?" |

Semua job memanggil Edge Function lewat `pg_net`. Riwayat job tersimpan di tabel `cron.job_run_details`.

### Worker (Edge Functions)
- `sync-sheet`, `notion-monthly-recap`, `weekly-backup`, nanti `embed-journal`.
- Semua idempoten: kunci unik per tanggal/bulan, pakai upsert. Dipanggil ulang tidak membuat data dobel.
- Gagal: catat di tabel `job_logs` (status, error, percobaan ke-), coba ulang di jadwal berikutnya.

### Sinkron offline di perangkat (outbox pattern)
1. Setiap simpan: tulis ke tabel Dexie + catat di tabel `outbox` (tabel, id, operasi) dalam satu transaksi.
2. **Debounce:** saat mengetik jurnal, simpan ke Dexie 500 ms setelah berhenti mengetik. Sinkron ke server 5 detik setelah perubahan terakhir, supaya tidak kirim tiap huruf.
3. **Pemicu sinkron:** event `online`, app dibuka/kembali fokus (`visibilitychange`), interval 5 menit saat app terbuka, tombol "Sinkron sekarang". Background Sync API tidak dipakai karena tidak didukung Safari/iPhone.
4. **Retry:** gagal kirim, coba lagi dengan jeda bertambah (2 dtk, 4, 8, ... maksimal 5 menit). Item outbox dihapus hanya setelah server konfirmasi.
5. **Konflik:** `updated_at` terbaru menang.
6. **Status di UI:** ikon kecil "tersimpan di perangkat" / "menyinkron" / "tersinkron" / "gagal, coba lagi".

## Nanti: pindah ke VPS + Dokploy
Belum dikerjakan sekarang. Cukup jaga supaya pindahnya mudah:
- Frontend tetap static build (`dist/`). Di VPS cukup Dockerfile 2 tahap: `oven/bun` untuk build, lalu Caddy/Nginx untuk serve.
- Semua konfigurasi lewat env (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), tidak di-hardcode.
- Supabase bisa tetap di cloud, atau di-self-host lewat template Supabase di Dokploy (Docker Compose). Data dipindah dengan `pg_dump`.
- Di VPS, ganti Vercel Authentication dengan Cloudflare Access (domain lewat Cloudflare).
- `pg_cron`, Edge Functions, dan migrasi ikut terbawa kalau Supabase di-self-host.

## Siap SaaS dari awal
- Setiap tabel punya kolom `user_id` dan Row Level Security (RLS) di Supabase. Anonymous sign-in sudah mengisi `user_id`, jadi struktur tidak berubah saat login diaktifkan.
- Pembayaran (Stripe / Midtrans / Lemon Squeezy) ditambah belakangan lewat Supabase Edge Functions.

## Catatan
- Supabase gratis mem-pause project setelah 7 hari tidak dipakai. Aplikasi dipakai harian, jadi aman. Data lokal tetap ada walau project ter-pause.
- Anonymous user hilang kalau data browser dihapus sebelum akun di-upgrade. Sediakan tombol export/backup sampai login diaktifkan.
- Notifikasi pengingat: web push di iPhone hanya jalan kalau PWA sudah di-"Add to Home Screen" (iOS 16.4+). Di Android jalan normal.

## Alternatif framework
- Next.js: pilih kalau nanti butuh landing page dengan SEO kuat. Lebih berat dari Vite.
