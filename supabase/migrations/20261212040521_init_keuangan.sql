-- =====================================================================
-- Migrasi awal Rutin: tabel core (settings) + modul Keuangan.
--
-- Pasangan TypeScript:
--   src/core/db/types.ts        (SyncedRow: id, user_id, updated_at, deleted)
--   src/core/settings/types.ts  (AppSettings)
--   src/modules/keuangan/db.ts  (7 tabel keuangan)
--
-- Pola yang sama di SEMUA tabel (supaya mesin sinkron bisa generik):
--   id          dibuat di perangkat (crypto.randomUUID), bukan oleh server
--   user_id     pemilik baris, terisi otomatis dari sesi login (auth.uid())
--   updated_at  diisi perangkat saat menyimpan. Konflik: yang terbaru menang
--   deleted     soft delete. Baris tidak pernah dihapus fisik supaya
--               penghapusan ikut tersinkron ke perangkat lain
--
-- Cara jalan: `supabase db push` (dijalankan manual oleh Wijdan).
-- Setelah itu generate tipe:
--   bunx supabase gen types typescript --project-id <ref> > src/core/sync/database.types.ts
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. SETTINGS (core)
-- Satu baris per user. id di aplikasi selalu 'app' (SETTINGS_ID),
-- jadi id berupa text dan primary key-nya gabungan (user_id, id):
-- setiap user boleh punya baris 'app' sendiri.
-- ---------------------------------------------------------------------
create table public.settings (
  id               text        not null default 'app',
  user_id          uuid        not null default auth.uid()
                               references auth.users (id) on delete cascade,
  theme            text        not null default 'dark'
                               check (theme in ('dark', 'light')),
  accent_color     text        not null default 'green'
                               check (accent_color in ('green', 'blue', 'orange')),
  enabled_modules  text[]      not null default '{}',
  sheets_sync_url  text,
  updated_at       timestamptz not null default now(),
  deleted          boolean     not null default false,
  primary key (user_id, id)
);


-- ---------------------------------------------------------------------
-- 2. BUDGET_MONTHS: budget per bulan dan persentase pos A/B/C + Overload
-- month format 'YYYY-MM' (sama dengan di Dexie).
-- ---------------------------------------------------------------------
create table public.budget_months (
  id            uuid          primary key,
  user_id       uuid          not null default auth.uid()
                              references auth.users (id) on delete cascade,
  month         text          not null check (month ~ '^\d{4}-\d{2}$'),
  total_budget  bigint        not null default 0,   -- rupiah, tanpa desimal
  pos_a_pct     numeric(5,2)  not null default 0,   -- contoh: 50.00 = 50%
  pos_b_pct     numeric(5,2)  not null default 0,
  pos_c_pct     numeric(5,2)  not null default 0,
  overload_pct  numeric(5,2)  not null default 40,
  updated_at    timestamptz   not null default now(),
  deleted       boolean       not null default false
);


-- ---------------------------------------------------------------------
-- 3. CATEGORIES: kategori pengeluaran + kata kunci untuk parser jurnal
-- ---------------------------------------------------------------------
create table public.categories (
  id             uuid        primary key,
  user_id        uuid        not null default auth.uid()
                             references auth.users (id) on delete cascade,
  name           text        not null,
  pos            text        not null check (pos in ('A', 'B', 'C')),
  is_daily_meal  boolean     not null default false,
  keywords       text[]      not null default '{}',
  updated_at     timestamptz not null default now(),
  deleted        boolean     not null default false
);


-- ---------------------------------------------------------------------
-- 4. JOURNAL_ENTRIES: satu jurnal teks bebas per hari
-- date = tanggal lokal Asia/Jakarta. confirmed_at terisi saat user
-- mengonfirmasi ringkasan.
-- (synced_at di PRD tidak dibuat: status sinkron cukup dicatat di outbox
--  perangkat, server tidak perlu tahu.)
-- ---------------------------------------------------------------------
create table public.journal_entries (
  id            uuid        primary key,
  user_id       uuid        not null default auth.uid()
                            references auth.users (id) on delete cascade,
  date          date        not null,
  text          text        not null default '',
  confirmed_at  timestamptz,
  updated_at    timestamptz not null default now(),
  deleted       boolean     not null default false
);


-- ---------------------------------------------------------------------
-- 5. EXPENSE_ITEMS: baris pengeluaran hasil parsing jurnal
-- entry_id -> journal_entries.id, category_id -> categories.id.
--
-- Sengaja TANPA foreign key ke tabel lain: data dikirim dari perangkat
-- per tabel, urutannya tidak dijamin. Kalau expense_items tiba lebih dulu
-- dari journal_entries, foreign key akan menolak dan sinkron macet.
-- Relasi tetap dijaga oleh aplikasi.
-- ---------------------------------------------------------------------
create table public.expense_items (
  id            uuid        primary key,
  user_id       uuid        not null default auth.uid()
                            references auth.users (id) on delete cascade,
  entry_id      uuid        not null,
  category_id   uuid,
  pos_override  text        check (pos_override in ('A', 'B', 'C', 'overload', 'excluded')),
  amount        bigint      not null,               -- rupiah
  source_text   text        not null default '',    -- potongan teks jurnal asalnya
  updated_at    timestamptz not null default now(),
  deleted       boolean     not null default false
);


-- ---------------------------------------------------------------------
-- 6. BANK_ACCOUNTS: saldo rekening dan biaya admin bulanan
-- ---------------------------------------------------------------------
create table public.bank_accounts (
  id                 uuid        primary key,
  user_id            uuid        not null default auth.uid()
                                 references auth.users (id) on delete cascade,
  name               text        not null,
  balance            bigint      not null default 0,
  monthly_admin_fee  bigint      not null default 0,
  updated_at         timestamptz not null default now(),
  deleted            boolean     not null default false
);


-- ---------------------------------------------------------------------
-- 7. BANK_HOLDS: dana yang disimpan/dipisah di bulan tertentu
-- ---------------------------------------------------------------------
create table public.bank_holds (
  id          uuid        primary key,
  user_id     uuid        not null default auth.uid()
                          references auth.users (id) on delete cascade,
  month       text        not null check (month ~ '^\d{4}-\d{2}$'),
  label       text        not null,
  amount      bigint      not null default 0,
  updated_at  timestamptz not null default now(),
  deleted     boolean     not null default false
);


-- ---------------------------------------------------------------------
-- 8. PLANNED_PAYMENTS: Rencana Pembayaran per bulan
-- ---------------------------------------------------------------------
create table public.planned_payments (
  id          uuid        primary key,
  user_id     uuid        not null default auth.uid()
                          references auth.users (id) on delete cascade,
  month       text        not null check (month ~ '^\d{4}-\d{2}$'),
  name        text        not null,
  amount      bigint      not null default 0,
  updated_at  timestamptz not null default now(),
  deleted     boolean     not null default false
);


-- =====================================================================
-- INDEX
-- Sinkron menarik data dengan: where user_id = ? and updated_at > ?
-- Jadi setiap tabel butuh index (user_id, updated_at).
-- Index lain mengikuti query yang sering dipakai (per bulan, per tanggal).
--
-- Catatan: month di budget_months dan date di journal_entries unik di
-- Dexie, tapi di sini sengaja index biasa (bukan unique). Kalau dua
-- perangkat offline sama-sama membuat bulan/tanggal yang sama dengan id
-- berbeda, unique constraint akan menolak upsert dan sinkron macet.
-- Duplikat seperti itu dirapikan oleh aplikasi.
-- =====================================================================
create index settings_user_updated_idx         on public.settings         (user_id, updated_at);
create index budget_months_user_updated_idx    on public.budget_months    (user_id, updated_at);
create index budget_months_user_month_idx      on public.budget_months    (user_id, month);
create index categories_user_updated_idx       on public.categories       (user_id, updated_at);
create index journal_entries_user_updated_idx  on public.journal_entries  (user_id, updated_at);
create index journal_entries_user_date_idx     on public.journal_entries  (user_id, date);
create index expense_items_user_updated_idx    on public.expense_items    (user_id, updated_at);
create index expense_items_entry_idx           on public.expense_items    (entry_id);
create index bank_accounts_user_updated_idx    on public.bank_accounts    (user_id, updated_at);
create index bank_holds_user_updated_idx       on public.bank_holds       (user_id, updated_at);
create index bank_holds_user_month_idx         on public.bank_holds       (user_id, month);
create index planned_payments_user_updated_idx on public.planned_payments (user_id, updated_at);
create index planned_payments_user_month_idx   on public.planned_payments (user_id, month);


-- =====================================================================
-- HAK AKSES + ROW LEVEL SECURITY (RLS)
--
-- grant  = role mana yang boleh menyentuh tabel lewat API.
--          User anonim (Anonymous Sign-In) tetap ber-role 'authenticated'.
--          Role 'anon' (belum punya sesi sama sekali) tidak diberi akses.
--          Tidak ada DELETE: penghapusan lewat soft delete (deleted = true).
-- RLS    = baris mana yang boleh dilihat/diubah. Setiap user hanya bisa
--          menyentuh baris dengan user_id = id dirinya sendiri.
--          (select auth.uid()) ditulis dalam select supaya Postgres
--          menghitungnya sekali per query, bukan per baris (lebih cepat).
--
-- Upsert dari sync.ts butuh tiga policy: select, insert, update.
-- =====================================================================

-- settings
alter table public.settings enable row level security;
grant select, insert, update on public.settings to authenticated;
create policy "settings: lihat milik sendiri"   on public.settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "settings: tambah milik sendiri"  on public.settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "settings: ubah milik sendiri"    on public.settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- budget_months
alter table public.budget_months enable row level security;
grant select, insert, update on public.budget_months to authenticated;
create policy "budget_months: lihat milik sendiri"   on public.budget_months for select to authenticated using ((select auth.uid()) = user_id);
create policy "budget_months: tambah milik sendiri"  on public.budget_months for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "budget_months: ubah milik sendiri"    on public.budget_months for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- categories
alter table public.categories enable row level security;
grant select, insert, update on public.categories to authenticated;
create policy "categories: lihat milik sendiri"   on public.categories for select to authenticated using ((select auth.uid()) = user_id);
create policy "categories: tambah milik sendiri"  on public.categories for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "categories: ubah milik sendiri"    on public.categories for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- journal_entries
alter table public.journal_entries enable row level security;
grant select, insert, update on public.journal_entries to authenticated;
create policy "journal_entries: lihat milik sendiri"   on public.journal_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "journal_entries: tambah milik sendiri"  on public.journal_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "journal_entries: ubah milik sendiri"    on public.journal_entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- expense_items
alter table public.expense_items enable row level security;
grant select, insert, update on public.expense_items to authenticated;
create policy "expense_items: lihat milik sendiri"   on public.expense_items for select to authenticated using ((select auth.uid()) = user_id);
create policy "expense_items: tambah milik sendiri"  on public.expense_items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "expense_items: ubah milik sendiri"    on public.expense_items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- bank_accounts
alter table public.bank_accounts enable row level security;
grant select, insert, update on public.bank_accounts to authenticated;
create policy "bank_accounts: lihat milik sendiri"   on public.bank_accounts for select to authenticated using ((select auth.uid()) = user_id);
create policy "bank_accounts: tambah milik sendiri"  on public.bank_accounts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "bank_accounts: ubah milik sendiri"    on public.bank_accounts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- bank_holds
alter table public.bank_holds enable row level security;
grant select, insert, update on public.bank_holds to authenticated;
create policy "bank_holds: lihat milik sendiri"   on public.bank_holds for select to authenticated using ((select auth.uid()) = user_id);
create policy "bank_holds: tambah milik sendiri"  on public.bank_holds for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "bank_holds: ubah milik sendiri"    on public.bank_holds for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- planned_payments
alter table public.planned_payments enable row level security;
grant select, insert, update on public.planned_payments to authenticated;
create policy "planned_payments: lihat milik sendiri"   on public.planned_payments for select to authenticated using ((select auth.uid()) = user_id);
create policy "planned_payments: tambah milik sendiri"  on public.planned_payments for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "planned_payments: ubah milik sendiri"    on public.planned_payments for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
