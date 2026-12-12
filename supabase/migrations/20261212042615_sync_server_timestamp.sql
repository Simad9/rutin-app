-- server_updated_at: jam SERVER saat baris terakhir diterima.
-- Dipakai sync.ts untuk menarik data, supaya jam perangkat yang
-- salah tidak membuat perubahan terlewat.
-- updated_at (jam perangkat) tetap dipakai untuk "terbaru menang".

create function public.sync_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Update yang lebih lama dari data di server diabaikan (terbaru menang).
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.server_updated_at := now();
  return new;
end;
$$;

-- Ulangi untuk 8 tabel: tambah kolom, index untuk tarik data, pasang trigger.
do $$
declare
  t text;
begin
  foreach t in array array[
    'settings', 'budget_months', 'categories', 'journal_entries',
    'expense_items', 'bank_accounts', 'bank_holds', 'planned_payments'
  ] loop
    execute format('alter table public.%I add column server_updated_at timestamptz not null default now()', t);
    execute format('create index %I on public.%I (user_id, server_updated_at)', t || '_user_server_updated_idx', t);
    execute format('create trigger sync_guard before insert or update on public.%I for each row execute function public.sync_guard()', t);
  end loop;
end;
$$;