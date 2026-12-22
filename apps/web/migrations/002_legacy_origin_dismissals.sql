CREATE TABLE IF NOT EXISTS legacy_origin_id_dismissals (
  product_id text NOT NULL,
  origin_id text NOT NULL,
  dismissed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, origin_id)
);
