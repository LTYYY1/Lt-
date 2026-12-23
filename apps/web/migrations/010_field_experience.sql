ALTER TABLE field_posts ADD COLUMN pinned_at timestamptz;
CREATE INDEX field_pins ON field_posts(owner_id,pinned_at) WHERE pinned_at IS NOT NULL;
CREATE TABLE field_history (
 actor text REFERENCES users(id), target text, seen_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(actor,target)
);
CREATE INDEX recent_field_history ON field_history(actor,seen_at DESC);