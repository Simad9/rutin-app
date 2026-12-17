# PRD: Rutin — Modul 1: Jurnal Pengeluaran

Status: v1.9 (siap review) (12 Des 2026). Bagian bertanda **[asumsi]** belum dikonfirmasi Wijdan.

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

### Visi: satu aplikasi untuk semua rutinitas
Rutin dibangun modular. Jurnal Pengeluaran adalah modul pertama; kebiasaan lain menyusul sebagai modul baru tanpa merombak yang sudah ada.
- **Bagian bersama:** navigasi, pengaturan, tema dan warna aksen, akun, offline + sinkron, backup, integrasi (Sheets, Notion).
- **Per modul:** halaman, tabel database, dan logika sendiri (contoh kode: `src/modules/keuangan/`).
- Menambah modul = menambah folder modul + tabel baru + menu baru. Modul bisa diaktifkan/dinonaktifkan di pengaturan.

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

- Persentase bisa diubah kapan saja (contoh 50/40/10 menjadi 60/30/10). Perubahan berlaku untuk bulan berjalan dan template bulan berikutnya; bulan yang sudah lewat tetap memakai persentasenya sendiri.
- Total persentase harus 100%. Aplikasi menampilkan indikator total (seperti sel H3) dan memberi peringatan jika belum 100%.
- Setiap pos menampilkan **terpakai** dan **sisa (selisih)**.
- Ringkasan bulan: budget, total terpakai, sisa bulan ini.
- Kategori yang tidak dikenal otomatis masuk ke pos 10%.
- Setiap kategori punya pos default, tapi setiap item bisa dipindah ke pos lain dengan satu ketukan. Contoh: `barang-barang` (belanja minimarket) default 50%, bisa dipindah ke 40% bila perlu.
- Bagian **"Tidak dihitung"** (di Sheets: "Tidak perlu dimasukin, demi kewarasan"): item yang dipindah ke sini tidak masuk pengeluaran bulanan.
  - Alur: tulis jurnal seperti biasa (semua item masuk pembagian), lalu buka Pembagian, pilih pos, ketuk kategorinya, dan tekan tombol "Tidak dihitung" pada pengeluaran yang mau dipisah. Pengeluaran lain di kategori yang sama tetap dihitung.
  - Isi "Tidak dihitung" bisa dilihat dari Pembagian, dan tiap item bisa dikembalikan ("Hitung lagi").
- Jumlah pos: 3 (tetap untuk MVP).

### Template bulanan
- Pencatatan per bulan. Saat ganti bulan, aplikasi otomatis membuat bulan baru dari template bulan sebelumnya: budget, persentase, kategori, dan kata kunci.
- Tidak perlu setup dari nol. Budget bisa diubah kapan saja untuk bulan itu.

### Saldo bank
- Mencatat saldo per rekening (contoh: BCA, BSI) beserta potongan biaya admin bulanan.
- Saldo dan biaya admin memakai 2 angka di belakang koma, sama seperti di spreadsheet (contoh Rp1.250.000,50).
- Total uang dari semua rekening.
- **Saldo bank terpisah dari pengeluaran:** saldo diisi manual kapan saja (misal dari m-banking) dan tidak dipotong budget maupun pengeluaran. Saldo tidak di-reset tiap bulan.
- Kartu "Uang di bank" tampil di Jurnal (HP, tablet, desktop) dan Pembagian: total uang, sisa setelah biaya admin, dan sisa untuk tiap permisalan uang psikologi.
- Budget bulanan (jatah) terpisah dari saldo bank: diisi dari template setiap tanggal 1.

### Uang psikologi (di halaman Saldo bank)
- Nominal uang yang ingin tetap tersimpan di bank, bebas berapa dan bebas berapa banyak (contoh: 500.000 dan 1.000.000). Cukup angka, tanpa label. Bisa ditambah, diubah, dan dihapus.
- Berlaku untuk gabungan semua rekening, tidak per bank.
- Uang psikologi berlaku terus, tidak terikat bulan dan tidak di-reset tiap bulan (tabel `bank_holds`, kolom `month` hanya mencatat bulan dibuat, kolom `label` dibiarkan kosong).
- **Setelah admin** = Total uang di bank − biaya admin semua rekening.
- Tiap nominal adalah **permisalan terpisah** (tidak dijumlah): sisa = Setelah admin − nominal itu. Contoh: 1.788.460,88 − 500.000 = 1.288.460,88 dan 1.788.460,88 − 1.000.000 = 788.460,88.
- "Dana disimpan" di halaman Rencana dan "Potong uang" dihapus.

### Overload
- Overload bukan pos atau kategori sendiri: ia bagian dari Pengeluaran sedang (40%).
- Seperti di spreadsheet, Pengeluaran sedang menampung 15 baris kategori (urut kemunculan pertama di bulan itu). Kategori ke-16 dan seterusnya dijumlahkan ke baris "Overload" di pos itu.
- Pemakaian pos 40% tetap menghitung semua kategorinya, termasuk baris Overload. Jadi hanya ada 3 pos: Makan & penting, Pengeluaran sedang, Tidak wajib.

### Estimasi Pengeluaran Bulanan
- Halaman (tab "Estimasi", dulu "Rencana Pembayaran") berisi daftar estimasi pengeluaran bulan ini, contoh: bayar kost, kuota, galon, bensin, listrik, makan + jajan, main (top up).
- Setiap baris punya nama dan nominal.
- Menampilkan **Budget − total estimasi** dan **Total uang di bank − total estimasi** (total bank sebelum dikurangi uang aman). Hasil minus boleh dan ditandai warna peringatan.
- Ikut tersalin ke bulan baru lewat template bulanan.

## 5. Fitur MVP

### 5.1 Jurnal Harian
- Satu entri per tanggal, berisi teks bebas.
- Tanggal dan nama hari terisi otomatis.
- Bisa membuka dan mengedit hari sebelumnya, termasuk hari yang terlewat (belum pernah ditulis), lewat pemilih tanggal atau daftar jurnal.
- Daftar jurnal per bulan menampilkan semua tanggal sampai hari ini; hari yang kosong ditandai "Belum ditulis".
- Bisa pindah ke bulan sebelumnya (daftar jurnal, Pembagian, Estimasi) dan lewat menu Arsip bulan.

### 5.2 Ringkasan Otomatis
- Sistem membaca jurnal dan membuat ringkasan per kategori, format sama seperti sekarang: `makan 32 - jajan 5 - obat 5`.
- Angka dibaca dalam ribuan: `5 ribu`, `5,5 ribu`, `17,5`, `16` menjadi Rp5.000, Rp5.500, Rp17.500, Rp16.000.
- Kategori ditebak dari kata kunci (makan siang, warteg, kwetiau → makan; molen, gorengan → jajan; galon → galon).
- Ringkasan tampil sebagai chip yang bisa diedit: ubah kategori, ubah angka, tambah, hapus.
- Tanpa tombol konfirmasi: chip langsung dihitung. Koreksi bila salah; hasil koreksi disimpan sebagai kata kunci baru, jadi tebakan makin akurat.
- Metode baca: aturan kata kunci + pola angka (gratis, jalan offline), tanpa AI. Opsi AI bisa ditambah nanti.
- Kata yang tidak dikenal tidak disembunyikan: chip memakai kata aslinya dengan tanda "?" dan warna peringatan (misal `payung ? 30`), plus keterangan jumlah yang belum dikenal. Sampai dipilih kategorinya, item masuk pos 10%.
- Dari dialog chip yang belum dikenal, user langsung memilih kategori yang ada atau membuat kategori baru, mengisi kata kuncinya (terisi otomatis dengan kata asli), dan memilih pos. Kata kunci tersimpan untuk jurnal berikutnya.
- Satu chip menggabungkan item sekategori; jika isinya lebih dari satu item, dialog chip menampilkan tiap item supaya bisa dipindah sendiri (misal ke "Tidak dihitung").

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
- Sinkron otomatis setiap ada perubahan chip, plus tombol "Sinkron sekarang".

### 5.5b Tautan Cepat
- Menu **Lainnya > Tautan**: simpan tautan ke spreadsheet Kalkulator Tabungan, Docs "Track Keuangan - NOW", halaman Notion, dan template. Sekali ketuk langsung terbuka di tab baru.
- Hanya alamat `https://`. Tautan disimpan di `settings.links` (ikut sinkron), tidak membuka atau mengubah isi dokumennya.
- Kartu Google Sheets dan Rekap Notion di Sinkron & backup punya tombol "Buka" ke tautan yang sesuai.

### 5.6 Offline dan Penyimpanan
- Data disimpan dulu di perangkat (IndexedDB via Dexie.js), sinkron ke Supabase saat online.
- Tanpa form login: Supabase anonymous sign-in, bisa di-upgrade ke akun nanti.
- Fitur **ekspor/backup** (JSON/CSV), karena data anonim bisa hilang jika data browser dihapus.

### 5.7 Preferensi Tampilan
- Dark mode (default) dan light mode.
- Warna aksen: hijau, biru, oranye.
- Gaya tenang dan minimalis (detail di design system).

### 5.8 Tutup Bulan dan Rekap ke Notion
- Setiap tanggal 1 (Asia/Jakarta), bulan baru otomatis dibuat dari template: hitungan kembali ke nol, jatah budget bulan itu terisi.
- Bulan sebelumnya tetap tersimpan dan bisa dilihat.
- Jurnal hari-hari bulan lalu yang terlewat (misal 28/29/30/31) masih bisa ditulis atau diedit. Semua hitungan bulan itu ikut berubah.
- Sheet Tabungan dikosongkan untuk bulan baru. Sebelum dikosongkan, data bulan lalu disalin ke tab arsip (misal `Arsip 2026-11`).
- Akhir bulan, aplikasi membuat halaman rekap di Notion "Catatan KeUang-an Selama Hidup", di bawah toggle tahun berjalan.
- Format judul sama seperti sekarang: `CATATAN BULAN 11 - Save = 2.194.500 ~ Per Bulan 4 Juta`.
- **Save** = budget − total terpakai di pos 10%, 40%, 50% (bagian "Tidak dihitung" tidak ikut).
- Isi halaman mengikuti template "Catatan rancangan keuangan": saldo bank, biaya admin, simpan di bank, lalu tiap pos dengan daftar kategori dan totalnya, plus "Uang Gak Dimasukin, Demi Kewarasan".
- Halaman Notion dibuat tanggal 1. Jika bulan itu diedit setelahnya, halaman Notion dan tab arsip ikut diperbarui.
- Integrasi lewat Notion API (gratis).

### 5.9 Setelah MVP
- **Impor riwayat dari Notion** (Agustus 2022 – sekarang): total per kategori per bulan dan nilai Save. Formatnya cukup konsisten, jadi ini sumber paling cepat untuk laporan tahunan.
- **Impor data lama per item** ("OLD Catatan Keuangan" dan Docs "NOW"): skrip sekali jalan yang memakai parser ringkasan yang sama. Item yang ragu ditandai untuk dicek manual.
- **Laporan tahunan:** total pengeluaran per tahun/bulan, per pos, per kategori, dan drill-down isi kategori (contoh: makan → warteg, kwetiau, ayam bakar) dari teks asli tiap item.

## 6. Alur Utama
1. Buka aplikasi di HP, langsung ke jurnal hari ini.
2. Tulis pengeluaran secara bebas.
3. Ringkasan otomatis muncul di bawah dan langsung dihitung. Koreksi chip bila perlu.
4. Dashboard dan Google Sheets ikut ter-update.

## 7. Model Data (ringkas)
| Tabel | Kolom utama |
|---|---|
| `settings` | `user_id`, `theme`, `accent_color`, `sheets_sync_url` |
| `budget_months` | `id`, `user_id`, `month`, `total_budget`, `pos_a_pct`, `pos_b_pct`, `pos_c_pct`, `overload_pct` |
| `categories` | `id`, `user_id`, `name`, `pos` (A/B/C), `is_daily_meal`, `keywords[]` |
| `journal_entries` | `id`, `user_id`, `date`, `text`, `confirmed_at`, `synced_at` |
| `expense_items` | `id`, `entry_id`, `user_id`, `category_id`, `pos_override` (A/B/C/overload/excluded), `amount` (rupiah), `source_text` |
| `bank_accounts` | `id`, `user_id`, `name`, `balance`, `monthly_admin_fee` (numeric 2 desimal) |
| `bank_holds` | `id`, `user_id`, `month`, `label`, `amount` (dana yang disimpan/dipisah) |
| `planned_payments` | `id`, `user_id`, `month`, `name`, `amount` |

Semua tabel memakai `user_id` + Row Level Security agar siap multi-user.

## 8. Kebutuhan Non-Fungsional
- Jurnal hari ini terbuka < 2 detik di HP.
- Ringkasan otomatis muncul < 1 detik setelah berhenti mengetik.
- Tidak ada data hilang saat offline.
- Format angka Indonesia (Rp, titik ribuan, koma desimal).
- Zona waktu Asia/Jakarta mengikuti perangkat.
- Test memakai data palsu. Data asli (jurnal, saldo, ekspor Sheets/Docs) untuk uji coba disimpan di folder `test-data/` yang di-ignore git dan tidak pernah di-push.

## 9. Ukuran Keberhasilan
- Tidak lagi membuka Docs dan Sheets untuk mencatat harian.
- Ringkasan otomatis benar tanpa koreksi di ≥ 80% hari, setelah 2 minggu pemakaian.
- Selesai mencatat satu hari < 1 menit.

## 10. Migrasi Data
- Impor jurnal dari Docs "Track Keungan - NOW" dan "OLD Catatan Keuangan" setelah MVP (lihat 5.9).
- Impor kategori dan kata kunci dari Kalkulator Tabungan.

## 11. Pertanyaan Terbuka
- Belum ada.

## 12. Alur Data

### Sumber kebenaran
- **Aplikasi (Supabase) adalah sumber utama.** Google Sheets dan Notion hanya menerima salinan (satu arah).
- Edit manual di tab `Data App` akan tertimpa saat sinkron berikutnya. Sheet Tabungan boleh diedit bebas karena hanya membaca dari `Data App` lewat rumus.
- Pengecualian: kategori dan kata kunci awal diimpor sekali dari sheet Tabungan.

### Alur harian
1. Tulis jurnal → tersimpan di HP (IndexedDB/Dexie) setiap beberapa detik.
2. Parser jalan di HP (tanpa internet) → chip muncul dan langsung dihitung.
3. Koreksi chip (opsional) → koreksi disimpan sebagai kata kunci baru.
4. Saat online → data naik ke Supabase.
5. Supabase → Edge Function → Apps Script → tab `Data App` di Sheets ter-update (maks. beberapa menit).

### Alur tanggal 1
1. Cron Supabase jam 00:05 WIB membuat bulan baru dari template.
2. Data bulan lalu disalin ke tab `Arsip YYYY-MM`, lalu `Data App` dikosongkan.
3. Halaman rekap dibuat di Notion.
4. Edit bulan lalu setelahnya → arsip dan halaman Notion diperbarui.

### Konflik sinkron
- Satu jurnal per tanggal. Jika tanggal yang sama diedit di dua perangkat saat offline, versi yang terakhir diedit yang dipakai.
- Versi sebelumnya disimpan di riwayat (`journal_entry_versions`), jadi tulisan tidak pernah hilang dan bisa dipulihkan.

### Format tab `Data App`
| Kolom | Contoh |
|---|---|
| `tanggal` | 2026-12-01 |
| `kategori` | makan |
| `pos` | 50 / 40 / 10 / overload / tidak_dihitung |
| `nominal` | 32000 |
| `teks_asli` | makan siang ayam bakar 17 ribu |

Plus blok ringkasan: budget, persentase tiap pos, terpakai dan sisa tiap pos, overload, total, makan per hari (1–31).

### Backup
- Tombol ekspor JSON/CSV kapan saja.
- Ekspor otomatis mingguan ke Google Drive.

## Lampiran A: Draf Kata Kunci Parser

Sumber: jurnal Desember 2026, rekap Notion November 2026, daftar Section 2 di sheet Tabungan. Kategori tanpa kata kunci yang cocok masuk pos 10%. Kategori 40% tetap satu per satu seperti di sheet (tidak dikelompokkan). Daftar ini akan bertambah dari koreksi sehari-hari.

| Kategori | Pos | Kata kunci |
|---|---|---|
| makan | 50% | makan, makan siang, makan malam, sarapan, warteg, nasi padang, ayam bakar, kwetiau, ketoprak, sabana, saban, nitip makan |
| jajan | 50% | jajan, molen, gorengan, indomaret (jajan), snack, minum, kopi, es |
| barang-barang | 50% | barang, alfamart, indomaret, minimarket, odol, sikat gigi, sabun, sabun cuci |
| sayur | 50% | sayur |
| obat | 40% | obat, salep, vitamin |
| barang kost | 40% | barang kost, untuk kamar, shopee (kost), stop kontak |
| galon | 40% | galon |
| cukur | 40% | cukur, potong rambut |
| kuota | 40% | kuota, pulsa |
| bensin | 40% | bensin, pertalite |
| token listrik | 40% | token listrik, listrik |
| parkir, maxim, tiket kereta, tiket bus, tap hp, top up flazz | 40% | masing-masing satu kategori |
| top up dana, top up gopay, top up google | 40% | masing-masing satu kategori |
| service, service motor, bengkel | 40% | masing-masing satu kategori |
| shampo, print, fotocopy, laundry, minyak kemiri, case hp | 40% | masing-masing satu kategori, kata kunci = namanya |
| grooming | 10% | grooming |
| claude | 10% | claude |

Aturan angka:
- `17 ribu`, `17rb`, `17k`, `17` → Rp17.000
- `5,5 ribu`, `5,5` → Rp5.500; `382,5` → Rp382.500
- `1 juta`, `1jt` → Rp1.000.000
- Kata kunci diambil dari frasa terdekat sebelum angka. Contoh: "terus malamnya beli ketoprak 14 ribu" → makan 14.
- Waktu makan ("siang", "malam", "pagi") tanpa nama makanan tetap dibaca `makan`, kecuali ada kata "jajan".

## Referensi
- Tech stack: `docs/tech-stack/tech-stack.md`
