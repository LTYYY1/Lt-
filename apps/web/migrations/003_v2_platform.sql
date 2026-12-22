-- V2 platform: accounts, producer subjects, bases, offerings, records, supply,
-- editorial controls, and consumer interactions. Bytes of new media are not stored here.

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  phone text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  phone_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS phone_challenges (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id),
  sent boolean NOT NULL DEFAULT false,
  channel text NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS platform_roles (
  user_id text NOT NULL REFERENCES users(id),
  role text NOT NULL CHECK (role IN ('admin', 'operator')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);

CREATE TABLE IF NOT EXISTS organizations (
  id text PRIMARY KEY,
  subject_type text NOT NULL,
  chain_roles text NOT NULL,
  legal_name text NOT NULL,
  display_name text NOT NULL,
  intro text,
  province_adcode text,
  city_adcode text,
  county_adcode text,
  province_name text,
  city_name text,
  county_name text,
  public_contact text,
  private_phone text,
  is_test boolean NOT NULL DEFAULT false,
  status text NOT NULL,
  verification_level text NOT NULL DEFAULT 'unverified',
  application_opinion text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_by text NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CHECK (status IN ('draft','ready','pending_review','approved','rejected','published','unpublished','archived')),
  CHECK (verification_level IN ('unverified','platform_reviewed','field_verified'))
);

CREATE INDEX IF NOT EXISTS idx_org_status ON organizations (status);

CREATE TABLE IF NOT EXISTS organization_members (
  org_id text NOT NULL REFERENCES organizations(id),
  user_id text NOT NULL REFERENCES users(id),
  member_role text NOT NULL CHECK (member_role IN ('owner','manager','submitter')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members (user_id);

CREATE TABLE IF NOT EXISTS bases (
  id text PRIMARY KEY,
  name text NOT NULL,
  summary text,
  intro text,
  province_adcode text,
  city_adcode text,
  county_adcode text,
  province_name text,
  city_name text,
  county_name text,
  location_label text,
  longitude double precision,
  latitude double precision,
  coordinate_system text,
  location_public boolean NOT NULL DEFAULT false,
  location_note text,
  is_test boolean NOT NULL DEFAULT false,
  status text NOT NULL,
  verification_level text NOT NULL DEFAULT 'unverified',
  created_by text NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CHECK (status IN ('draft','ready','pending_review','approved','rejected','published','unpublished','archived')),
  CHECK (verification_level IN ('unverified','platform_reviewed','field_verified'))
);

CREATE INDEX IF NOT EXISTS idx_bases_status ON bases (status);

CREATE TABLE IF NOT EXISTS base_parties (
  id text PRIMARY KEY,
  base_id text NOT NULL REFERENCES bases(id),
  org_id text NOT NULL REFERENCES organizations(id),
  party_role text NOT NULL CHECK (party_role IN ('creator','operator','manager','submitter')),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (base_id, org_id, party_role)
);

CREATE INDEX IF NOT EXISTS idx_base_parties_org ON base_parties (org_id);

CREATE TABLE IF NOT EXISTS base_region_links (
  id text PRIMARY KEY,
  base_id text NOT NULL REFERENCES bases(id),
  region_origin_id text NOT NULL REFERENCES origins(id),
  note text NOT NULL,
  status text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (base_id, region_origin_id),
  CHECK (status IN ('draft','ready','pending_review','approved','rejected','published','unpublished','archived'))
);

CREATE TABLE IF NOT EXISTS producer_offerings (
  id text PRIMARY KEY,
  org_id text NOT NULL REFERENCES organizations(id),
  public_product_id text NOT NULL,
  title text NOT NULL,
  variety_note text,
  description text,
  process_note text,
  external_url text,
  is_test boolean NOT NULL DEFAULT false,
  status text NOT NULL,
  verification_level text NOT NULL DEFAULT 'unverified',
  created_by text NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CHECK (status IN ('draft','ready','pending_review','approved','rejected','published','unpublished','archived')),
  CHECK (verification_level IN ('unverified','platform_reviewed','field_verified'))
);

CREATE INDEX IF NOT EXISTS idx_offerings_org ON producer_offerings (org_id);
CREATE INDEX IF NOT EXISTS idx_offerings_product ON producer_offerings (public_product_id);

CREATE TABLE IF NOT EXISTS offering_base_relations (
  id text PRIMARY KEY,
  offering_id text NOT NULL REFERENCES producer_offerings(id),
  base_id text NOT NULL REFERENCES bases(id),
  note text NOT NULL,
  evidence text,
  status text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  released_at timestamptz,
  CHECK (status IN ('draft','ready','pending_review','approved','rejected','published','unpublished','archived'))
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_offering_base_open
  ON offering_base_relations (offering_id, base_id)
  WHERE released_at IS NULL;

CREATE TABLE IF NOT EXISTS production_records (
  id text PRIMARY KEY,
  org_id text NOT NULL REFERENCES organizations(id),
  base_id text NOT NULL REFERENCES bases(id),
  offering_id text NOT NULL REFERENCES producer_offerings(id),
  public_product_id text NOT NULL,
  stage text NOT NULL,
  occurred_on date NOT NULL,
  note text,
  is_test boolean NOT NULL DEFAULT false,
  status text NOT NULL,
  verification_level text NOT NULL DEFAULT 'unverified',
  submitted_by text NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CHECK (status IN ('draft','ready','pending_review','approved','rejected','published','unpublished','archived')),
  CHECK (verification_level IN ('unverified','platform_reviewed','field_verified'))
);

CREATE INDEX IF NOT EXISTS idx_records_org ON production_records (org_id, status);

CREATE TABLE IF NOT EXISTS supply_listings (
  id text PRIMARY KEY,
  org_id text NOT NULL REFERENCES organizations(id),
  offering_id text NOT NULL REFERENCES producer_offerings(id),
  base_id text REFERENCES bases(id),
  stock_state text NOT NULL CHECK (stock_state IN ('in_stock','out_of_stock')),
  quantity_note text,
  available_until date,
  public_contact text,
  external_url text,
  note text,
  is_test boolean NOT NULL DEFAULT false,
  status text NOT NULL,
  verification_level text NOT NULL DEFAULT 'unverified',
  created_by text NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CHECK (status IN ('draft','ready','pending_review','approved','rejected','published','unpublished','archived')),
  CHECK (verification_level IN ('unverified','platform_reviewed','field_verified'))
);

CREATE INDEX IF NOT EXISTS idx_supply_org ON supply_listings (org_id, status);

CREATE TABLE IF NOT EXISTS platform_files (
  id text PRIMARY KEY,
  org_id text REFERENCES organizations(id),
  uploaded_by text NOT NULL REFERENCES users(id),
  media_type text NOT NULL,
  content_type text NOT NULL,
  byte_size integer NOT NULL,
  sha256 text NOT NULL,
  storage_name text NOT NULL,
  original_name text,
  caption text,
  review_status text NOT NULL,
  is_field_capture boolean NOT NULL DEFAULT false,
  field_capture_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CHECK (review_status IN ('draft','pending_review','approved','rejected','archived'))
);

CREATE INDEX IF NOT EXISTS idx_platform_files_org ON platform_files (org_id);

CREATE TABLE IF NOT EXISTS platform_file_links (
  id text PRIMARY KEY,
  file_id text NOT NULL REFERENCES platform_files(id),
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  UNIQUE (file_id, entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_platform_file_links_entity ON platform_file_links (entity_type, entity_id);

CREATE TABLE IF NOT EXISTS review_events (
  id text PRIMARY KEY,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  action text NOT NULL,
  from_status text,
  to_status text,
  actor_user_id text,
  opinion text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_review_entity ON review_events (entity_type, entity_id, created_at);

CREATE TABLE IF NOT EXISTS user_saves (
  user_id text NOT NULL REFERENCES users(id),
  mode text NOT NULL CHECK (mode IN ('favorite','follow')),
  kind text NOT NULL,
  entity_id text NOT NULL,
  label text NOT NULL,
  href text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mode, kind, entity_id)
);

CREATE TABLE IF NOT EXISTS browse_events (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id),
  kind text NOT NULL,
  entity_id text NOT NULL,
  title text NOT NULL,
  href text NOT NULL,
  seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_browse_user ON browse_events (user_id, seen_at);

CREATE TABLE IF NOT EXISTS inquiries (
  id text PRIMARY KEY,
  from_user_id text NOT NULL REFERENCES users(id),
  org_id text NOT NULL REFERENCES organizations(id),
  offering_id text,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_inquiries_org ON inquiries (org_id, created_at);

CREATE TABLE IF NOT EXISTS feedback_reports (
  id text PRIMARY KEY,
  user_id text REFERENCES users(id),
  target_kind text NOT NULL,
  target_id text NOT NULL,
  reason text NOT NULL,
  detail text,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS catalog_shelf (
  product_id text PRIMARY KEY,
  shelf text NOT NULL CHECK (shelf IN ('on','off','archived')),
  sort_order integer,
  note text,
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS homepage_features (
  id text PRIMARY KEY,
  product_id text NOT NULL UNIQUE,
  sort_order integer NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS topic_items (
  topic_slug text NOT NULL,
  product_id text NOT NULL,
  sort_order integer NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  PRIMARY KEY (topic_slug, product_id)
);

CREATE TABLE IF NOT EXISTS product_aliases (
  product_id text NOT NULL,
  alias text NOT NULL,
  PRIMARY KEY (product_id, alias)
);

CREATE TABLE IF NOT EXISTS product_redirects (
  from_id text PRIMARY KEY,
  to_id text NOT NULL,
  note text NOT NULL,
  actor_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS season_windows (
  id text PRIMARY KEY,
  product_id text NOT NULL,
  region_adcode text,
  region_name text,
  variety text,
  year integer,
  months_json text NOT NULL,
  note text,
  source_note text NOT NULL,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_season_product ON season_windows (product_id);

CREATE TABLE IF NOT EXISTS related_links (
  product_id text NOT NULL,
  related_id text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, related_id)
);
