# PRD: Rutin — Modul 1: Jurnal Pengeluaran

Status: v1.0 (siap review) (11 Des 2026). Bagian bertanda **[asumsi]** belum dikonfirmasi Wijdan.

## 1. Latar Belakang
Wijdan punya beberapa kebiasaan harian yang saat ini tersebar di banyak alat (Google Docs, Google Sheets, Notion). Setiap hari ada langkah manual yang berulang, sehingga terasa repot. Aplikasi ini menyatukan kebiasaan-kebiasaan itu dan memotong langkah yang tidak perlu.

Modul pertama: **jurnal pengeluaran harian**. Modul kebiasaan lain menyusul setelah ini jadi.

### Alur saat ini
1. Di Google Docs "Track Keungan - NOW", setiap hari menulis jurnal bebas.
   Contoh: *"Selasa, beli jajan molen 5 ribu, terus makan siang ayam bakar 17 ribu, terus makan malamnya kwetiau 15 ribu"*
2. Di bawahnya menulis ringkasan manual per kategori dalam ribuan rupiah: `(makan 32 - jajan 5)`.
3. Di Google Sheets "Kalkulator Tabungan", klik tombol bintang (Apps Script) untuk mengambil ringkasan dari Docs dan memasukkannya ke pembagian budget.

### Masalah
- Menjumlahkan ringkasan per kategori dilakukan manual setiap hari.
- Harus pindah antara Docs dan Sheets.
- Docs dan Sheets kurang nyaman dibuka di HP.

### Yang harus dijaga
Momen **mengingat dan menulis** pengeluaran secara bebas. Bagian ini yang dinikmati Wijdan, jadi tidak diganti dengan form isian kaku.

## 2. Tujuan
- Menulis jurnal hari ini di HP atau laptop dalam satu layar.
- Sistem menjumlahkan pengeluaran per kategori dari jurnal, tanpa menulis ringkasan manual.
- Pembagian budget bulanan dan sisa budget langsung terlihat, tanpa klik tombol di Sheets.
- Tetap tersinkron ke Google Sheets Kalkulator Tabungan.
- Bisa dipakai offline, tersimpan ke database saat online.
- Biaya Rp0.

### Bukan tujuan (MVP)
- Login dan multi-user (dipakai Wijdan saja dulu).
- Modul kebiasaan lain.
- Koneksi otomatis ke bank/e-wallet.
- Fitur SaaS (pembayaran, landing page).

## 3. Pengguna
- **Utama:** Wijdan, pakai di laptop (web) dan HP (PWA).
- **Nanti:** pengguna SaaS.

## 4. Konsep Budget (dari sheet Tabungan)
Budget bulanan bisa diatur bebas (contoh Rp4.000.000 atau Rp5.000.000). Budget dibagi ke beberapa pos dengan persentase yang ditulis sendiri. Nominal tiap pos mengikuti persentase x budget.

Pembagian saat ini:

| Pos | Porsi | Isi |
|---|---|---|
| Makan & penting | 50% | makan per hari + tambahan (jajan, barang-barang, sayur) |
| Pengeluaran sedang | 40% | kategori dari daftar "Section 2": parkir, maxim, cukur, beli shampo, tiket kereta, print, fotocopy, service, top up dana, bensin, galon, service motor, laundry, top up gopay, kuota, vitamin, gopay, bengkel, minyak kemiri, tiket bus, top up google, stop kontak, obat, top up flazz, token listrik, tap hp, case hp, untuk kamar, barang kost |
| Tidak wajib | 10% | pengeluaran tidak wajib, investasi, dll. (contoh: claude) |

- Total persentase harus 100%. Aplikasi menampilkan indikator total (seperti sel H3) dan memberi peringatan jika belum 100%.
- Setiap pos menampilkan **terpakai** dan **sisa (selisih)**.
- Ringkasan bulan: budget, total terpakai, sisa bulan ini.
- Kategori yang tidak dikenal otomatis masuk ke pos 10%.
- Setiap kategori punya pos default, tapi setiap item bisa dipindah ke pos lain dengan satu ketukan. Contoh: `barang-barang` (belanja minimarket) default 50%, bisa dipindah ke 40% bila perlu.
- Bagian **"Tidak dihitung"** (di Sheets: "Tidak perlu dimasukin, demi kewarasan"): item yang dipindah ke sini tidak masuk pengeluaran bulanan.
- Jumlah pos: 3 (tetap untuk MVP).

### Template bulanan
- Pencatatan per bulan. Saat ganti bulan, aplikasi otomatis membuat bulan baru dari template bulan sebelumnya: budget, persentase, kategori, dan kata kunci.
- Tidak perlu setup dari nol. Budget bisa diubah kapan saja untuk bulan itu.

### Saldo bank
- Mencatat saldo per rekening (contoh: BCA, BSI) beserta potongan biaya admin bulanan.
- Mencatat dana yang disimpan/dipisah di bank (contoh: simpan 500.000, simpan 1.000.000 gabungan) dan sisa saldo setelahnya.
- Total uang dari semua rekening.
- **Potong Uang** = Total Uang − rancangan pengeluaran bulan ini (budget + rencana pembayaran). Boleh minus, karena sebagian uang disimpan di dana lain yang bisa dicairkan.

### Overload (cadangan)
- Pos cadangan di luar 100%, default 15% dari budget.
- Jika pos 40% sudah penuh, kelebihannya otomatis masuk ke Overload.
- Persentase Overload bisa diubah. Hanya pos 40% yang luber ke Overload.

### Rencana Pembayaran
- Menu daftar rencana pembayaran bulan ini, contoh: bayar kost, kuota, galon, bensin, listrik, makan + jajan, main (top up).
- Setiap baris punya nama dan nominal. Totalnya ikut mengurangi Potong Uang.
- Ikut tersalin ke bulan baru lewat template bulanan.

## 5. Fitur MVP

### 5.1 Jurnal Harian
- Satu entri per tanggal, berisi teks bebas.
- Tanggal dan nama hari terisi otomatis.
- Bisa membuka dan mengedit hari sebelumnya.
- Daftar jurnal per bulan, seperti dokumen sekarang.

### 5.2 Ringkasan Otomatis
- Sistem membaca jurnal dan membuat ringkasan per kategori, format sama seperti sekarang: `makan 32 - jajan 5 - obat 5`.
- Angka dibaca dalam ribuan: `5 ribu`, `5,5 ribu`, `17,5`, `16` menjadi Rp5.000, Rp5.500, Rp17.500, Rp16.000.
- Kategori ditebak dari kata kunci (makan siang, warteg, kwetiau → makan; molen, gorengan → jajan; galon → galon).
- Ringkasan tampil sebagai chip yang bisa diedit: ubah kategori, ubah angka, tambah, hapus.
- Wijdan konfirmasi ringkasan (satu ketukan). Hasil koreksi disimpan sebagai kata kunci baru, jadi tebakan makin akurat.
- Metode baca: aturan kata kunci + pola angka (gratis, jalan offline) **[asumsi]**. Opsi AI bisa ditambah nanti.

### 5.3 Dashboard Budget Bulanan
- Tampilan terpisah "Pembagian": input budget bulanan dan persentase tiap pos (default 50/40/10), dengan indikator total 100%.
- Kartu per pos: terpakai, sisa, progress bar.
- Pos C: rekap makan per hari (seperti grid Day 1–31) dan tambahan.
- Ringkasan: budget, terpakai, sisa bulan ini.

### 5.4 Kelola Kategori
- Daftar kategori, pos tujuannya, dan kata kuncinya.
- Bisa tambah kategori baru kapan saja.
- Data awal diambil dari Kalkulator Tabungan.

### 5.5 Sinkron Google Sheets
- Bisa, gratis, lewat Google Apps Script di Kalkulator Tabungan (Web App) yang dipanggil Supabase Edge Function.
- Sheet yang disinkron: **Tabungan** saja dulu. Sheet Kekayaan dan lainnya menyusul.
- Arah aplikasi → Sheets: total per kategori dan makan per hari masuk ke sel yang sama seperti hasil tombol bintang sekarang.
- Arah Sheets → aplikasi: daftar kategori dan budget bulanan bisa dibaca dari Sheets.
- Aplikasi menulis ke tab khusus (misal `Data App`) di spreadsheet, bukan langsung ke sel layout Tabungan. Sheet Tabungan cukup mengambil angka dari tab itu lewat rumus, jadi layout bisa diubah tanpa merusak sinkron.
- Sinkron otomatis setelah ringkasan dikonfirmasi, plus tombol "Sinkron sekarang".

### 5.6 Offline dan Penyimpanan
- Data disimpan dulu di perangkat (IndexedDB via Dexie.js), sinkron ke Supabase saat online.
- Tanpa form login: Supabase anonymous sign-in, bisa di-upgrade ke akun nanti.
- Fitur **ekspor/backup** (JSON/CSV), karena data anonim bisa hilang jika data browser dihapus.

### 5.7 Preferensi Tampilan
- Dark mode (default) dan light mode.
- Warna aksen: hijau, biru, oranye.
- Gaya tenang dan minimalis (detail di design system).

### 5.8 Setelah MVP
- **Impor data lama** ("OLD Catatan Keuangan" dan Docs "NOW"): skrip sekali jalan yang memakai parser ringkasan yang sama. Item yang ragu ditandai untuk dicek manual.
- **Laporan tahunan:** total pengeluaran per tahun/bulan, per pos, per kategori, dan drill-down isi kategori (contoh: makan → warteg, kwetiau, ayam bakar) dari teks asli tiap item.

## 6. Alur Utama
1. Buka aplikasi di HP, langsung ke jurnal hari ini.
2. Tulis pengeluaran secara bebas.
3. Ringkasan otomatis muncul di bawah, cek dan koreksi bila perlu, lalu konfirmasi.
4. Dashboard dan Google Sheets ikut ter-update.

## 7. Model Data (ringkas)
| Tabel | Kolom utama |
|---|---|
| `settings` | `user_id`, `theme`, `accent_color`, `sheets_sync_url` |
| `budget_months` | `id`, `user_id`, `month`, `total_budget`, `pos_a_pct`, `pos_b_pct`, `pos_c_pct`, `overload_pct` |
| `categories` | `id`, `user_id`, `name`, `pos` (A/B/C), `is_daily_meal`, `keywords[]` |
| `journal_entries` | `id`, `user_id`, `date`, `text`, `confirmed_at`, `synced_at` |
| `expense_items` | `id`, `entry_id`, `user_id`, `category_id`, `pos_override` (A/B/C/overload/excluded), `amount` (rupiah), `source_text` |
| `bank_accounts` | `id`, `user_id`, `name`, `balance`, `monthly_admin_fee` |
| `bank_holds` | `id`, `user_id`, `month`, `label`, `amount` (dana yang disimpan/dipisah) |
| `planned_payments` | `id`, `user_id`, `month`, `name`, `amount` |

Semua tabel memakai `user_id` + Row Level Security agar siap multi-user.

## 8. Kebutuhan Non-Fungsional
- Jurnal hari ini terbuka < 2 detik di HP.
- Ringkasan otomatis muncul < 1 detik setelah berhenti mengetik.
- Tidak ada data hilang saat offline.
- Format angka Indonesia (Rp, titik ribuan, koma desimal).
- Zona waktu Asia/Jakarta mengikuti perangkat.

## 9. Ukuran Keberhasilan
- Tidak lagi membuka Docs dan Sheets untuk mencatat harian.
- Ringkasan otomatis benar tanpa koreksi di ≥ 80% hari, setelah 2 minggu pemakaian.
- Selesai mencatat satu hari < 1 menit.

## 10. Migrasi Data
- Impor jurnal dari Docs "Track Keungan - NOW" dan "OLD Catatan Keuangan" setelah MVP (lihat 5.8).
- Impor kategori dan kata kunci dari Kalkulator Tabungan.

## 11. Pertanyaan Terbuka
- Belum ada.

## Referensi
- Tech stack: `docs/tech-stack/tech-stack.md`
