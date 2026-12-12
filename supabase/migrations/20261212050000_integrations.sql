-- =====================================================================
-- Integrasi: Google Sheets, backup Google Drive, rekap Notion.
--
-- Tabel di sini HANYA dipakai Edge Function (kunci secret, menembus RLS).
-- RLS aktif tanpa policy + akses API dicabut, jadi app (anon/authenticated)
-- tidak bisa membaca atau mengubahnya.
--
-- Setelah `supabase db push`, jalankan SEKALI di SQL Editor (jangan di
-- migrasi, karena berisi rahasia):
--   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
--   select vault.create_secret('<CRON_SECRET>', 'cron_secret');
--   insert into public.integration_owners (user_id) values ('<user_id>');
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;


-- ---------------------------------------------------------------------
-- 1. INTEGRATION_OWNERS: user yang datanya dikirim ke Sheets/Drive/Notion.
-- Token integrasi (Apps Script, Notion) ada di Supabase secrets dan milik
-- satu orang, jadi daftar ini diisi manual lewat SQL Editor, bukan dari app.
-- ---------------------------------------------------------------------
create table public.integration_owners (
  user_id     uuid        primary key references auth.users (id) on delete cascade,
  sheets      boolean     not null default true,
  backup      boolean     not null default true,
  notion      boolean     not null default true,
  created_at  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 2. SYNC_STATE: penanda "sudah diproses sampai server_updated_at berapa"
-- per user per job. Dipakai cron 5 menit untuk mendeteksi data berubah.
-- ---------------------------------------------------------------------
create table public.sync_state (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  job        text        not null,
  last_seen  timestamptz not null default '1970-01-01',
  primary key (user_id, job)
);


-- ---------------------------------------------------------------------
-- 3. MONTHLY_RECAPS: satu baris per user per bulan.
-- notion_page_id disimpan supaya rekap tidak dobel kalau dipicu ulang:
-- halaman yang sama diperbarui, bukan dibuat baru.
-- ---------------------------------------------------------------------
create table public.monthly_recaps (
  user_id           uuid        not null references auth.users (id) on delete cascade,
  month             text        not null check (month ~ '^\d{4}-\d{2}$'),
  notion_page_id    text,
  notion_synced_at  timestamptz,
  sheet_synced_at   timestamptz,
  primary key (user_id, month)
);


-- ---------------------------------------------------------------------
-- 4. JOB_LOGS: riwayat setiap job (berhasil/gagal). Tanpa isi jurnal atau
-- nominal, hanya nama job, status, dan pesan error.
-- ---------------------------------------------------------------------
create table public.job_logs (
  id          bigint      generated always as identity primary key,
  job         text        not null,
  user_id     uuid,
  status      text        not null check (status in ('ok', 'error', 'skipped')),
  detail      text,
  created_at  timestamptz not null default now()
);
create index job_logs_created_idx on public.job_logs (created_at desc);


-- Tertutup untuk app: RLS tanpa policy + cabut akses API.
alter table public.integration_owners enable row level security;
alter table public.sync_state         enable row level security;
alter table public.monthly_recaps     enable row level security;
alter table public.job_logs           enable row level security;
revoke all on public.integration_owners, public.sync_state,
              public.monthly_recaps, public.job_logs
  from anon, authenticated;


-- =====================================================================
-- JADWAL (pg_cron, zona waktu UTC. WIB = UTC+7)
-- Semua job memanggil Edge Function lewat pg_net dengan header
-- x-cron-secret. URL project dan secret dibaca dari Vault saat jalan.
-- =====================================================================
create schema if not exists private;

create function private.invoke_edge_function(fn text, body jsonb default '{}')
returns bigint
language sql
security definer
set search_path = ''
as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/' || fn,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := body,
    timeout_milliseconds := 60000
  );
$$;
revoke all on function private.invoke_edge_function(text, jsonb) from public, anon, authenticated;

-- Tiap 5 menit: tulis ulang bulan yang datanya berubah ke Sheets.
select cron.schedule('sync-sheet-dirty', '*/5 * * * *',
  $$ select private.invoke_edge_function('sync-sheet', '{"mode":"dirty"}') $$);

-- Tiap 30 menit: perbarui rekap Notion bulan lalu yang diedit setelah ditutup.
select cron.schedule('notion-recap-dirty', '*/30 * * * *',
  $$ select private.invoke_edge_function('notion-monthly-recap', '{"mode":"dirty"}') $$);

-- Setiap hari 00:05 WIB (17:05 UTC). Fungsi hanya bekerja kalau hari ini
-- tanggal 1 di Asia/Jakarta: arsipkan bulan lalu, Data App diisi bulan baru,
-- lalu buat rekap Notion bulan lalu.
select cron.schedule('month-close-sheet', '5 17 * * *',
  $$ select private.invoke_edge_function('sync-sheet', '{"mode":"month_close"}') $$);
select cron.schedule('month-close-notion', '10 17 * * *',
  $$ select private.invoke_edge_function('notion-monthly-recap', '{"mode":"month_close"}') $$);

-- Minggu 02:00 WIB = Sabtu 19:00 UTC.
select cron.schedule('weekly-backup', '0 19 * * 6',
  $$ select private.invoke_edge_function('weekly-backup', '{}') $$);

-- Bersihkan job_logs dan riwayat cron yang lebih dari 30 hari (hemat ruang).
select cron.schedule('cleanup-logs', '30 18 * * *', $$
  delete from public.job_logs where created_at < now() - interval '30 days';
  delete from cron.job_run_details where end_time < now() - interval '30 days';
$$);
