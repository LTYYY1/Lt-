create table if not exists editorial_stories (
  slot text primary key, content jsonb not null, editor text references users(id), updated_at timestamptz default now()
);
create table if not exists editorial_images (
  id text primary key, content_type text not null, data bytea not null, editor text references users(id), created_at timestamptz default now()
);
