alter table production_records add column batch text, add column season text;
create table field_posts (
 id text primary key, owner_id text not null references users(id), org_id text references organizations(id),
 product text not null, title text not null, note text not null, kind text not null,
 status text not null default 'pending', starts_at timestamptz, created_at timestamptz default now(),
 media_type text, mime text, media bytea, source text, series text
);
create index field_post_visibility on field_posts(status,created_at desc);
create table field_flags (
 actor text references users(id), kind text, target text, primary key(actor,kind,target)
);
create index field_target on field_flags(target,kind);
create table field_notes (
 id text primary key, actor text references users(id), kind text not null, target text not null,
 reply text, content text not null, created_at timestamptz default now(), hidden boolean default false
);
create index field_notes_target on field_notes(target,created_at);
create table field_profiles (
 actor text primary key references users(id), bio text, avatar text, cover text
);
