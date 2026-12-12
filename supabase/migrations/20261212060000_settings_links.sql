-- Tautan cepat milik user (spreadsheet, Docs, Notion, template).
-- Format: [{ "id": uuid, "label": text, "url": https, "kind": sheets|docs|notion|template|lainnya }]
alter table public.settings
  add column links jsonb not null default '[]'::jsonb
  check (jsonb_typeof(links) = 'array');
