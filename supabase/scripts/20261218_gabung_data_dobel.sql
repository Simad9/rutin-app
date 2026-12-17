-- Sekali jalan: gabungkan data dobel yang dibuat terpisah di tiap perangkat
-- (sebelum perbaikan id tetap). Jalankan di Supabase SQL Editor.
-- 1. Backup dulu ke schema privat backup_20261218 (tidak terbuka lewat API).
-- 2. Kategori dobel per nama: sisakan yang terbaru, keyword digabung, item dipindah.
-- 3. Budget bulan dobel: sisakan yang terbaru.
-- 4. Jurnal dobel per tanggal: teks digabung, item dipindah ke satu jurnal.
-- Baris yang kalah hanya ditandai deleted = true (soft delete), tidak dihapus.
do $$
declare r record;
begin
  create schema if not exists backup_20261218;
  revoke all on schema backup_20261218 from public, anon, authenticated;
  create table backup_20261218.categories as select * from public.categories;
  create table backup_20261218.budget_months as select * from public.budget_months;
  create table backup_20261218.journal_entries as select * from public.journal_entries;
  create table backup_20261218.expense_items as select * from public.expense_items;

  for r in
    select user_id, name, (array_agg(id order by updated_at desc, id))[1] winner,
           (array_agg(id order by updated_at desc, id))[2:] losers
    from public.categories where not deleted group by user_id, name having count(*) > 1
  loop
    update public.categories c set keywords = (
        select coalesce(array_agg(distinct k), '{}') from public.categories x, unnest(x.keywords) k
        where x.user_id = r.user_id and x.name = r.name and not x.deleted),
      updated_at = now() where c.id = r.winner;
    update public.expense_items set category_id = r.winner, updated_at = now()
      where category_id = any(r.losers);
    update public.categories set deleted = true, updated_at = now() where id = any(r.losers);
  end loop;

  for r in
    select (array_agg(id order by updated_at desc, id))[2:] losers
    from public.budget_months where not deleted group by user_id, month having count(*) > 1
  loop
    update public.budget_months set deleted = true, updated_at = now() where id = any(r.losers);
  end loop;

  for r in
    select user_id, date,
           (array_agg(id order by length(text) desc, updated_at desc, id))[1] winner,
           (array_agg(id order by length(text) desc, updated_at desc, id))[2:] losers,
           string_agg(nullif(btrim(text), ''), E'\n' order by updated_at) merged
    from public.journal_entries where not deleted group by user_id, date having count(*) > 1
  loop
    update public.journal_entries set text = coalesce(r.merged, ''), updated_at = now() where id = r.winner;
    update public.expense_items set entry_id = r.winner, updated_at = now() where entry_id = any(r.losers);
    update public.journal_entries set deleted = true, updated_at = now() where id = any(r.losers);
  end loop;
end $$;

-- Cek hasil: aktif harus sama dengan unik, item yatim harus 0.
select 'categories' t, count(*) filter (where not deleted) aktif, count(distinct name) filter (where not deleted) unik from public.categories
union all select 'budget_months', count(*) filter (where not deleted), count(distinct month) filter (where not deleted) from public.budget_months
union all select 'journal', count(*) filter (where not deleted), count(distinct date) filter (where not deleted) from public.journal_entries
union all select 'item yatim', count(*), 0 from public.expense_items e where not deleted and (not exists (select 1 from public.journal_entries j where j.id=e.entry_id and not j.deleted) or (e.category_id is not null and not exists (select 1 from public.categories c where c.id=e.category_id and not c.deleted)));
