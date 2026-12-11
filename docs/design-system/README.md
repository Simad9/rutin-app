# Design System — Rutin

Gaya: **tenang & minimalis**, warna krem hangat, **dark mode sebagai default** + light mode, aksen bisa dipilih user (hijau / biru / oranye).

Basis kode: Tailwind CSS + shadcn/ui (sesuai rekomendasi tech stack). Token disimpan di `tokens.json` (format DTCG, bisa di-sync ke Figma variables lewat FigCraft) dan `theme.css` (CSS variables untuk shadcn/ui).

## 1. Prinsip

1. **Tenang** — sedikit warna, banyak ruang kosong. Aksen hanya untuk aksi utama dan progres.
2. **Jelas** — satu aksi utama per layar. Teks pendek.
3. **Ramah jempol** — target sentuh minimal 44×44 px (PWA di HP).
4. **Aksesibel** — semua pasangan teks/latar lolos WCAG AA (≥ 4.5:1).

## 2. Warna

### Netral (krem hangat)

| Token | Dark (default) | Light | Pemakaian |
|---|---|---|---|
| `background` | `#1A1815` | `#FAF6EF` | latar halaman |
| `card` | `#23201C` | `#FFFDF8` | kartu, sheet, popover |
| `muted` | `#2D2924` | `#F1EBE0` | latar sekunder, skeleton |
| `border` | `#3A352E` | `#E4DCCD` | garis, input |
| `foreground` | `#EDE6DA` | `#2B2620` | teks utama |
| `muted-foreground` | `#A39A8C` | `#6B6256` | teks sekunder |

### Aksen (dipilih user di Preferensi)

| Aksen | Dark: `primary` / teks di atasnya | Light: `primary` / teks di atasnya |
|---|---|---|
| Hijau (sage) — default | `#8DB89A` / `#1A1815` | `#4E7A5D` / `#FFFFFF` |
| Biru (dusty) | `#8FB3D1` / `#1A1815` | `#46708F` / `#FFFFFF` |
| Oranye (terracotta) | `#E0A07A` / `#1A1815` | `#A85A2E` / `#FFFFFF` |

Kontras terukur: semua ≥ 4.9:1 (light) dan ≥ 7.9:1 (dark).

### Semantik

| Token | Dark | Light | Pemakaian |
|---|---|---|---|
| `success` | `#8DB89A` | `#4E7A5D` | kebiasaan selesai |
| `warning` | `#E3C07A` | `#8A6A1F` | streak hampir putus |
| `destructive` | `#E58A80` | `#B4463C` | hapus, error |

Catatan: jika aksen = hijau, `success` tetap sama; status selesai juga ditandai ikon ✓, bukan warna saja.

## 3. Tipografi

Font: **Poppins** (Regular 400, Medium 500, SemiBold 600). Angka streak/statistik pakai `font-variant-numeric: tabular-nums`.

| Token | Ukuran / line-height | Berat | Pemakaian |
|---|---|---|---|
| `display` | 30 / 36 | 600 | angka streak besar |
| `h1` | 24 / 32 | 600 | judul halaman |
| `h2` | 20 / 28 | 600 | judul seksi |
| `h3` | 18 / 26 | 500 | judul kartu |
| `body` | 16 / 24 | 400 | teks utama |
| `small` | 14 / 20 | 400 | label, meta |
| `caption` | 12 / 16 | 500 | badge, keterangan |

## 4. Spacing, radius, bayangan

- **Spacing**: kelipatan 4 px → `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`. Padding layar HP 16 px, desktop 24 px.
- **Radius**: `sm 8` (input, badge), `md 12` (tombol, kartu — default), `lg 16` (sheet, dialog), `full` (avatar, chip).
- **Bayangan**: minim. Dark mode pakai border, bukan bayangan. Light: `0 1px 2px rgb(43 38 32 / 0.06)`.
- **Motion**: 150–200 ms, `ease-out`. Hormati `prefers-reduced-motion`.

## 5. Layout

- Mobile first. Lebar konten maks 640 px (fokus), dashboard desktop maks 1024 px.
- HP: bottom navigation (4 item maks). Desktop (≥ 768 px): sidebar kiri.

## 6. Komponen (shadcn/ui)

Komponen dasar dari shadcn/ui, tanpa modifikasi besar:
`Button`, `Card`, `Input`, `Textarea`, `Checkbox`, `Switch`, `Dialog`, `Sheet` (drawer bawah di HP), `Tabs`, `Badge`, `Progress`, `Toast (Sonner)`, `Calendar`, `Dropdown Menu`, `Tooltip`.

Komponen khusus aplikasi:

| Komponen | Isi |
|---|---|
| `HabitCard` | nama, ikon, streak, tombol check besar (44 px) |
| `HabitCheck` | lingkaran; kosong → terisi aksen + ✓, animasi 150 ms |
| `StreakBadge` | 🔥 + angka, warna `warning` saat hampir putus |
| `HeatmapCalendar` | grid hari ala kontribusi, 4 tingkat opasitas aksen |
| `ProgressRing` | progres harian (x/y kebiasaan) |
| `AccentPicker` | 3 lingkaran warna di halaman Preferensi |
| `ThemeToggle` | Dark / Light / Sistem |
| `EmptyState` | ilustrasi garis sederhana + 1 tombol aksi |

Ikon: **Lucide** (bawaan shadcn/ui), stroke 1.75.

## 7. Preferensi tema (fitur)

- Pilihan: **Mode** (Dark default / Light / Sistem) dan **Aksen** (Hijau default / Biru / Oranye).
- Implementasi: atribut di `<html>` → `class="dark"` + `data-accent="green|blue|orange"`. Lihat `theme.css`.
- Simpan di `localStorage` dulu; nanti sinkron ke profil user di Supabase.
- Set atribut sebelum render (script kecil di `<head>`) supaya tidak berkedip.

## 8. Referensi gaya

Aplikasi untuk inspirasi nuansa tenang/minimalis: **Things 3**, **Bear**, **Daylio**, **Loop Habit Tracker**, **Streaks**. Cari di Dribbble/Mobbin dengan kata kunci `habit tracker minimal`, `warm neutral dark UI`.

## 9. FigCraft (ArtCraft)

FigCraft dari ArtCraft (getartcraft.com/apps/figcraft) adalah aplikasi desain native (Rust), offline, tanpa Figma. Terinstall di `C:\Program Files\ArtCraft\FigCraft`.

- File desain disimpan sebagai `.figcraft` di `docs/design-system/figcraft/`.
- Token di `tokens.json` dibuat jadi **variables** dengan mode Light/Dark, plus koleksi Aksen (hijau/biru/oranye).
- Agen AI mengakses lewat MCP di `.mcp.json`:
  - `figcraft` (headless, tanpa jendela): `figcraft-cli mcp --automation-read-root <folder> --automation-write-root <folder>`. Hasil baru terlihat setelah file disimpan lalu dibuka ulang di app.
  - `figcraft-live` (bisa ditonton langsung): buka app dengan `figcraft.exe --control 47821 --automation-read-root <folder> --automation-write-root <folder> <file>`, lalu server `figcraft-cli mcp --attach 47821`.

### File: `figcraft/rutin-design-system.figcraft`

- **Variables**
  - `Color` (mode Dark default, Light): background, card, muted, border, foreground, muted-foreground, success, warning, destructive, primary, primary-foreground. `primary` dan `primary-foreground` adalah alias ke koleksi `Accent` (Dark → `*-dark`, Light → `*-light`).
  - `Accent` (mode Green default, Blue, Orange): primary-dark, primary-light, primary-foreground-dark, primary-foreground-light. Ganti mode Accent di frame untuk mengganti aksen, mode Color untuk Dark/Light.
  - `Spacing`: spacing/4 … spacing/64. `Radius`: radius/sm 8, md 12, lg 16, full 9999.
- **Text styles** (Poppins): display, h1, h2, h3, body, small, caption.
- **Halaman Foundations**: swatch warna, aksen, skala tipografi, spacing, radius — versi Dark dan Light, semua terikat ke variables.
- **Halaman Components**: Button (Primary/Secondary/Ghost/Destructive), Input, Card, HabitCheck (Unchecked/Checked, 44 px), StreakBadge (Default/At risk), HabitCard, AccentPicker, ThemeToggle. Frame kanan berisi instance dari komponen yang sama dalam mode Light.
- **Preview PNG**: `figcraft/preview/foundations.png`, `figcraft/preview/components.png`.

### Prototipe (di file yang sama)

Halaman tambahan di `rutin-design-system.figcraft` untuk prototipe Modul Keuangan (mobile 390×844, dark default).
- **Halaman Komponen App**: ikon Lucide (`Icon/*`), SideItem, SideNav, NavRail, Chip, ListRow, PosCard, NavItem, BottomNav (varian Aktif), TopBar (tombol kembali = back), DayRow, PayRow, DayCell, Field. Button punya properti teks `Label`.
- **Halaman Prototype**: 01 Jurnal hari ini, 02 Ubah chip (sheet/overlay), 03 Daftar jurnal, 03b Jurnal hari lalu, 04 Pembagian, 05 Detail pos 50%, 06 Atur pembagian, 06b Total belum 100%, 07 Rencana pembayaran, 08 Saldo bank, 09 Lainnya, 10 Kategori, 11 Tampilan, 12 Sinkron & backup. Flow mulai di 01.
- Tampilan: pilihan Gelap/Terang dan aksen mengganti mode variable `Color` dan `Accent` saat presentasi.
- Preview PNG: `figcraft/preview/prototype.png`.
- **Halaman Prototype Desktop & Tablet**: desktop 1440×900 dengan `SideNav` (sidebar), tablet 834×1194 dengan `NavRail`. Desktop: D1 Jurnal (daftar hari + editor + panel ringkasan), D3 Pembagian (pos 2 kolom), D5 Rencana, D6/D7 Lainnya dua panel (Tampilan, Saldo bank), dialog D2 Ubah chip dan D4 Atur pembagian (overlay tengah). Tablet: T1–T5 dengan isi yang sama, satu kolom + grid 2 kolom. Flow `Rutin · Desktop` mulai D1, `Rutin · Tablet` mulai T1.
- Preview PNG desktop/tablet: `figcraft/preview/prototype-desktop-tablet.png`.

## File di folder ini

- `README.md` — dokumen ini
- `tokens.json` — design token DTCG (sumber kebenaran)
- `theme.css` — CSS variables untuk Tailwind v4 + shadcn/ui
