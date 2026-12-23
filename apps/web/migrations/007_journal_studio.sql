alter table bases add column if not exists visit_enabled boolean not null default false;
create table if not exists catalog_edits (
  product_id text primary key, content jsonb not null, editor text references users(id),
  updated_at timestamptz not null default now()
);
create index if not exists public_journal_dates on production_records (occurred_on desc) where status='published' and deleted_at is null;
