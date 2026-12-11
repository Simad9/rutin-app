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
| Hosting | Cloudflare Pages atau Vercel (gratis) | Deploy otomatis dari GitHub |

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

## Siap SaaS dari awal
- Setiap tabel punya kolom `user_id` dan Row Level Security (RLS) di Supabase. Anonymous sign-in sudah mengisi `user_id`, jadi struktur tidak berubah saat login diaktifkan.
- Pembayaran (Stripe / Midtrans / Lemon Squeezy) ditambah belakangan lewat Supabase Edge Functions.

## Catatan
- Supabase gratis mem-pause project setelah 7 hari tidak dipakai. Aplikasi dipakai harian, jadi aman. Data lokal tetap ada walau project ter-pause.
- Anonymous user hilang kalau data browser dihapus sebelum akun di-upgrade. Sediakan tombol export/backup sampai login diaktifkan.
- Notifikasi pengingat: web push di iPhone hanya jalan kalau PWA sudah di-"Add to Home Screen" (iOS 16.4+). Di Android jalan normal.

## Alternatif framework
- Next.js: pilih kalau nanti butuh landing page dengan SEO kuat. Lebih berat dari Vite.
