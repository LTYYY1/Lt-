alter table inquiries add column if not exists reply text;
alter table inquiries add column if not exists replied_at timestamptz;
alter table inquiries add column if not exists replied_by text references users(id);
